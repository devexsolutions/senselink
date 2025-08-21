import { Router, Request, Response } from 'express';
import { ContentModel, CreateContentData } from '../models/Content.js';
import { authenticateToken, userRateLimit } from '../middleware/auth.js';
import { body, query, validationResult } from 'express-validator';
import multer from 'multer';
import { AIService } from '../services/aiService.js';
import { insertVector, searchVectors, COLLECTIONS } from '../config/qdrant.js';
import { redisClient } from '../config/redis.js';

const router = Router();
const aiService = new AIService();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow images, audio, video, and text files
    const allowedMimes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/flac',
      'video/mp4', 'video/mpeg', 'video/quicktime', 'video/webm', 'video/avi',
      'text/plain', 'application/pdf', 'application/json'
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// Content validation middleware
const contentValidation = [
  body('title').isLength({ min: 1, max: 255 }).trim(),
  body('description').optional().isLength({ max: 1000 }).trim(),
  body('tags').optional().isArray(),
  body('is_public').optional().isBoolean(),
  body('visual_brightness').optional().isIn(['very_dark', 'dark', 'medium', 'bright', 'very_bright']),
  body('visual_contrast').optional().isIn(['very_low', 'low', 'medium', 'high', 'very_high']),
  body('visual_color_temperature').optional().isIn(['very_warm', 'warm', 'neutral', 'cool', 'very_cool']),
  body('visual_saturation').optional().isIn(['very_low', 'low', 'medium', 'high', 'very_high']),
  body('auditory_volume').optional().isIn(['very_quiet', 'quiet', 'medium', 'loud', 'very_loud']),
  body('auditory_pitch').optional().isIn(['very_low', 'low', 'medium', 'high', 'very_high']),
  body('auditory_tempo').optional().isIn(['very_slow', 'slow', 'medium', 'fast', 'very_fast']),
  body('tactile_texture').optional().isIn(['very_smooth', 'smooth', 'medium', 'rough', 'very_rough']),
  body('tactile_temperature').optional().isIn(['very_cold', 'cold', 'neutral', 'warm', 'very_warm']),
  body('tactile_hardness').optional().isIn(['very_soft', 'soft', 'medium', 'hard', 'very_hard'])
];

// Upload and process content
router.post('/upload', authenticateToken, userRateLimit(100, 3600000), upload.single('file'), contentValidation, async (req: Request, res: Response) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'File is required'
      });
    }

    const {
      title,
      description,
      tags,
      is_public = false,
      visual_brightness,
      visual_contrast,
      visual_color_temperature,
      visual_saturation,
      auditory_volume,
      auditory_pitch,
      auditory_tempo,
      tactile_texture,
      tactile_temperature,
      tactile_hardness
    } = req.body;

    // Determine content type
    let contentType: 'image' | 'audio' | 'video' | 'text';
    if (req.file.mimetype.startsWith('image/')) {
      contentType = 'image';
    } else if (req.file.mimetype.startsWith('audio/')) {
      contentType = 'audio';
    } else if (req.file.mimetype.startsWith('video/')) {
      contentType = 'video';
    } else {
      contentType = 'text';
    }

    // Convert file to base64 for processing
    const fileData = req.file.buffer.toString('base64');
    const fileUrl = `data:${req.file.mimetype};base64,${fileData}`;

    // Generate embeddings based on content type
    let textEmbedding: number[] | null = null;
    let imageEmbedding: number[] | null = null;
    let audioEmbedding: number[] | null = null;
    let multimodalEmbedding: number[] | null = null;

    try {
      switch (contentType) {
        case 'image':
          const embeddingResult = await AIService.generateImageEmbedding(fileUrl);
          imageEmbedding = Array.isArray(embeddingResult) ? embeddingResult : embeddingResult.embedding;
          // Also analyze image for text content
          const imageAnalysis = await AIService.analyzeImage(fileUrl);
          if (imageAnalysis) {
            const embeddingResult = await AIService.generateTextEmbedding(imageAnalysis.toString());
            textEmbedding = Array.isArray(embeddingResult) ? embeddingResult : embeddingResult.embedding;
          }
          break;
        
        case 'audio':
          const audioResult = await AIService.generateAudioEmbedding(fileUrl);
          audioEmbedding = Array.isArray(audioResult) ? audioResult : audioResult.embedding;
          // Also transcribe audio for text content
          const audioAnalysis = await AIService.analyzeAudio(fileUrl);
          if (audioAnalysis) {
            const embeddingResult = await AIService.generateTextEmbedding(audioAnalysis.toString());
            textEmbedding = Array.isArray(embeddingResult) ? embeddingResult : embeddingResult.embedding;
          }
          break;
        
        case 'text':
          const textContent = req.file.buffer.toString('utf-8');
          const textEmbeddingResult = await AIService.generateTextEmbedding(textContent);
          textEmbedding = Array.isArray(embeddingResult) ? embeddingResult : embeddingResult.embedding;
          break;
        
        case 'video':
          // For video, we'll treat it as multimodal (image + audio)
          const imageEmbeddingResult = await AIService.generateImageEmbedding(fileUrl);
          imageEmbedding = Array.isArray(imageEmbeddingResult) ? imageEmbeddingResult : imageEmbeddingResult.embedding;
          const audioEmbeddingResult = await AIService.generateAudioEmbedding(fileUrl);
          audioEmbedding = Array.isArray(audioEmbeddingResult) ? audioEmbeddingResult : audioEmbeddingResult.embedding;
          break;
      }

      // Generate multimodal embedding if we have multiple modalities
      if ((textEmbedding && imageEmbedding) || (textEmbedding && audioEmbedding) || (imageEmbedding && audioEmbedding)) {
        const multimodalResult = await AIService.generateMultimodalEmbedding(
          textEmbedding || undefined,
          imageEmbedding || undefined,
          audioEmbedding || undefined
        );
        multimodalEmbedding = Array.isArray(multimodalResult) ? multimodalResult : multimodalResult.embedding;
      }
    } catch (embeddingError) {
      console.error('Embedding generation error:', embeddingError);
      // Continue without embeddings - they can be generated later
    }

    // Create content data
    const contentData: CreateContentData = {
      title,
      description: description || '',
      file_type: contentType as 'image' | 'audio' | 'video' | 'text',
      file_path: fileUrl,
      file_size: req.file.size,
      mime_type: req.file.mimetype,
      uploaded_by: req.user!.id,
      tags: tags ? (Array.isArray(tags) ? tags : [tags]) : [],
      is_public: Boolean(is_public),
      sensory_attributes: {
        visual: visual_brightness || visual_contrast || visual_color_temperature || visual_saturation ? {
          brightness: visual_brightness || 0,
          contrast: visual_contrast || 0,
          colors: [],
          objects: []
        } : undefined,
        auditory: auditory_volume || auditory_pitch || auditory_tempo ? {
          volume: auditory_volume || 0,
          frequency_range: '',
          instruments: [],
          mood: ''
        } : undefined,
        tactile: tactile_texture || tactile_temperature || tactile_hardness ? {
          texture: tactile_texture || '',
          temperature: tactile_temperature || '',
          hardness: tactile_hardness || '',
          weight: ''
        } : undefined
      }
    };

    // Save content to database
    const content = await ContentModel.create(contentData);

    // Store embeddings in Qdrant
    try {
      if (textEmbedding) {
        await insertVector(COLLECTIONS.TEXT_EMBEDDINGS, content.id, textEmbedding, {
          content_type: contentType,
          user_id: req.user!.id,
          is_public: is_public
        });
      }
      if (imageEmbedding) {
        await insertVector(COLLECTIONS.IMAGE_EMBEDDINGS, content.id, imageEmbedding, {
          content_type: contentType,
          user_id: req.user!.id,
          is_public: is_public
        });
      }
      if (audioEmbedding) {
        await insertVector(COLLECTIONS.AUDIO_EMBEDDINGS, content.id, audioEmbedding, {
          content_type: contentType,
          user_id: req.user!.id,
          is_public: is_public
        });
      }
      if (multimodalEmbedding) {
        await insertVector(COLLECTIONS.MULTIMODAL_EMBEDDINGS, content.id, multimodalEmbedding, {
          content_type: contentType,
          user_id: req.user!.id,
          is_public: is_public
        });
      }
    } catch (qdrantError) {
      console.error('Qdrant storage error:', qdrantError);
      // Continue - embeddings can be stored later
    }

    res.status(201).json({
      success: true,
      message: 'Content uploaded and processed successfully',
      data: { content }
    });
  } catch (error) {
    console.error('Content upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Content upload failed'
    });
  }
});

// Get content by ID
router.get('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const content = await ContentModel.findById(id);
    
    if (!content) {
      return res.status(404).json({
        success: false,
        error: 'Content not found'
      });
    }

    // Check if user has access to this content
    if (!content.is_public && content.uploaded_by !== req.user!.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { content }
    });
  } catch (error) {
    console.error('Get content error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get content'
    });
  }
});

// Get user's content
router.get('/user/my', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { limit = 20, offset = 0, content_type } = req.query;
    
    const filters: any = {};
    if (content_type) filters.content_type = content_type;
    
    const content = await ContentModel.findByUser(
      req.user!.id,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      success: true,
      data: content
    });
  } catch (error) {
    console.error('Get user content error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user content'
    });
  }
});

// Get public content
router.get('/public/list', async (req: Request, res: Response) => {
  try {
    const { limit = 20, offset = 0, content_type, tags } = req.query;
    
    const filters: any = {};
    if (content_type) filters.content_type = content_type;
    if (tags) filters.tags = (tags as string).split(',').map(tag => tag.trim());
    
    const content = await ContentModel.findPublic(
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      success: true,
      data: content
    });
  } catch (error) {
    console.error('Get public content error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get public content'
    });
  }
});

// Update content
router.put('/:id', authenticateToken, contentValidation, async (req: Request, res: Response) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const content = await ContentModel.findById(id);
    
    if (!content) {
      return res.status(404).json({
        success: false,
        error: 'Content not found'
      });
    }

    // Check if user owns this content
    if (content.uploaded_by !== req.user!.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    const updateData = req.body;
    const updatedContent = await ContentModel.update(id, updateData);

    res.json({
      success: true,
      message: 'Content updated successfully',
      data: { content: updatedContent }
    });
  } catch (error) {
    console.error('Update content error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update content'
    });
  }
});

// Delete content
router.delete('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const content = await ContentModel.findById(id);
    
    if (!content) {
      return res.status(404).json({
        success: false,
        error: 'Content not found'
      });
    }

    // Check if user owns this content
    if (content.uploaded_by !== req.user!.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Delete from database
    const deleted = await ContentModel.delete(id);
    if (!deleted) {
      return res.status(500).json({
        success: false,
        error: 'Failed to delete content'
      });
    }

    // TODO: Delete from Qdrant collections
    // TODO: Delete file from storage if using external storage

    res.json({
      success: true,
      message: 'Content deleted successfully'
    });
  } catch (error) {
    console.error('Delete content error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete content'
    });
  }
});

// Get content statistics
router.get('/stats/overview', authenticateToken, async (req: Request, res: Response) => {
  try {
    const stats = await ContentModel.getStats();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get content stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get content statistics'
    });
  }
});

export default router;