import { Router, Request, Response } from 'express';
import { SearchService } from '../services/searchService.js';
import { authenticateToken, userRateLimit } from '../middleware/auth.js';
import { body, query, validationResult } from 'express-validator';
import multer from 'multer';
import { redisClient } from '../config/redis.js';
import crypto from 'crypto';

const router = Router();

// Helper function to map brightness values to ranges
function mapBrightnessToRange(brightness: string): { min: number; max: number } {
  switch (brightness) {
    case 'very_dark': return { min: 0, max: 20 };
    case 'dark': return { min: 20, max: 40 };
    case 'medium': return { min: 40, max: 60 };
    case 'bright': return { min: 60, max: 80 };
    case 'very_bright': return { min: 80, max: 100 };
    default: return { min: 0, max: 100 };
  }
}

// Helper function to generate basic suggestions
async function generateBasicSuggestions(type: string, limit: number): Promise<string[]> {
  const suggestions: string[] = [];
  
  switch (type) {
    case 'text':
      suggestions.push('Buscar documentos', 'Buscar artículos', 'Buscar notas');
      break;
    case 'image':
      suggestions.push('Buscar fotos', 'Buscar ilustraciones', 'Buscar gráficos');
      break;
    case 'audio':
      suggestions.push('Buscar música', 'Buscar podcasts', 'Buscar grabaciones');
      break;
    case 'multimodal':
      suggestions.push('Buscar contenido mixto', 'Buscar presentaciones', 'Buscar videos');
      break;
    default:
      suggestions.push('Buscar todo', 'Explorar contenido', 'Buscar reciente');
  }
  
  return suggestions.slice(0, limit);
}

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow images, audio, and video files
    const allowedMimes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4',
      'video/mp4', 'video/mpeg', 'video/quicktime', 'video/webm'
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, audio, and video files are allowed.'));
    }
  }
});

// Search validation middleware
const searchValidation = [
  query('q').optional().isString().trim(),
  query('type').optional().isIn(['text', 'image', 'audio', 'multimodal']),
  query('tags').optional().isString(),
  query('visual_brightness').optional().isIn(['very_dark', 'dark', 'medium', 'bright', 'very_bright']),
  query('visual_contrast').optional().isIn(['very_low', 'low', 'medium', 'high', 'very_high']),
  query('visual_color_temperature').optional().isIn(['very_warm', 'warm', 'neutral', 'cool', 'very_cool']),
  query('visual_saturation').optional().isIn(['very_low', 'low', 'medium', 'high', 'very_high']),
  query('auditory_volume').optional().isIn(['very_quiet', 'quiet', 'medium', 'loud', 'very_loud']),
  query('auditory_pitch').optional().isIn(['very_low', 'low', 'medium', 'high', 'very_high']),
  query('auditory_tempo').optional().isIn(['very_slow', 'slow', 'medium', 'fast', 'very_fast']),
  query('tactile_texture').optional().isIn(['very_smooth', 'smooth', 'medium', 'rough', 'very_rough']),
  query('tactile_temperature').optional().isIn(['very_cold', 'cold', 'neutral', 'warm', 'very_warm']),
  query('tactile_hardness').optional().isIn(['very_soft', 'soft', 'medium', 'hard', 'very_hard']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 })
];

// Main search endpoint
router.get('/search', authenticateToken, userRateLimit(5, 60), searchValidation, async (req: Request, res: Response) => {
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

    const {
      q: query,
      type = 'text',
      tags,
      visual_brightness,
      visual_contrast,
      visual_color_temperature,
      visual_saturation,
      auditory_volume,
      auditory_pitch,
      auditory_tempo,
      tactile_texture,
      tactile_temperature,
      tactile_hardness,
      limit = 20,
      offset = 0
    } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    // Build search filters
    const filters: any = {};
    if (tags) filters.tags = (tags as string).split(',').map(tag => tag.trim());
    
    // Visual filters
    if (visual_brightness) filters.visual_brightness = visual_brightness;
    if (visual_contrast) filters.visual_contrast = visual_contrast;
    if (visual_color_temperature) filters.visual_color_temperature = visual_color_temperature;
    if (visual_saturation) filters.visual_saturation = visual_saturation;
    
    // Auditory filters
    if (auditory_volume) filters.auditory_volume = auditory_volume;
    if (auditory_pitch) filters.auditory_pitch = auditory_pitch;
    if (auditory_tempo) filters.auditory_tempo = auditory_tempo;
    
    // Tactile filters
    if (tactile_texture) filters.tactile_texture = tactile_texture;
    if (tactile_temperature) filters.tactile_temperature = tactile_temperature;
    if (tactile_hardness) filters.tactile_hardness = tactile_hardness;

    // Build search query object
    const searchQuery = {
      text: query as string,
      tags: filters.tags,
      sensoryFilters: {
        visual: {
          brightness: visual_brightness ? mapBrightnessToRange(visual_brightness as string) : undefined,
          // Add other visual filters as needed
        },
        auditory: {
          mood: auditory_volume, // Map these appropriately
          // Add other auditory filters as needed
        },
        tactile: {
          texture: tactile_texture as string,
          temperature: tactile_temperature as string,
          hardness: tactile_hardness as string
        }
      },
      limit: parseInt(limit as string),
      threshold: 0.7
    };

    // Generate cache key
    const queryHash = crypto.createHash('md5').update(JSON.stringify(searchQuery)).digest('hex');
    
    // Check cache first
    const cachedResults = await SearchService.getCachedSearchResults(queryHash);
    if (cachedResults) {
      return res.json({
        success: true,
        data: cachedResults,
        cached: true
      });
    }

    // Perform search
    const searchResults = await SearchService.search({
      ...searchQuery,
      sensoryFilters: {
        ...searchQuery.sensoryFilters,
        auditory: {
          mood: String(searchQuery.sensoryFilters.auditory.mood)
        }
      }
    }, req.user!.id);
    
    // Cache results
    await SearchService.cacheSearchResults(queryHash, searchResults);

    res.json({
      success: true,
      data: searchResults
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      success: false,
      error: 'Search failed'
    });
  }
});

// File-based search endpoint
router.post('/search/file', authenticateToken, userRateLimit(5, 60), upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req?.file) {
      return res.status(400).json({
        success: false,
        error: 'File is required for file-based search'
      });
    }

    const { type = 'auto', limit = 20, offset = 0 } = req.body;
    
    // Determine search type based on file type if auto
    let searchType = type;
    if (type === 'auto') {
      if (req.file.mimetype.startsWith('image/')) {
        searchType = 'image';
      } else if (req.file.mimetype.startsWith('audio/')) {
        searchType = 'audio';
      } else {
        searchType = 'multimodal';
      }
    }

    // Save file temporarily for processing
    const tempFilePath = `/tmp/${Date.now()}_${req.file.originalname}`;
    require('fs').writeFileSync(tempFilePath, req.file.buffer);

    // Build search query object
    const searchQuery = {
      filePath: tempFilePath,
      fileType: searchType as 'image' | 'audio' | 'video' | 'text',
      tags: req.body.tags ? req.body.tags.split(',').map((tag: string) => tag.trim()) : undefined,
      limit: parseInt(limit),
      threshold: 0.7
    };

    // Generate cache key
    const queryHash = crypto.createHash('md5').update(JSON.stringify(searchQuery)).digest('hex');
    
    // Check cache first
    const cachedResults = await SearchService.getCachedSearchResults(queryHash);
    if (cachedResults) {
      // Clean up temp file
      require('fs').unlinkSync(tempFilePath);
      return res.json({
        success: true,
        data: cachedResults,
        cached: true
      });
    }

    // Perform search
    const searchResults = await SearchService.search(searchQuery, req.user!.id);
    
    // Cache results
    await SearchService.cacheSearchResults(queryHash, searchResults);
    
    // Clean up temp file
    require('fs').unlinkSync(tempFilePath);

    res.json({
      success: true,
      data: searchResults
    });
  } catch (error) {
    console.error('File search error:', error);
    res.status(500).json({
      success: false,
      error: 'File search failed'
    });
  }
});

// Get similar content
router.get('/similar/:contentId', authenticateToken, userRateLimit(5, 60), async (req: Request, res: Response) => {
  try {
    const { contentId } = req.params;
    const { limit = 10 } = req.query;

    const similarContent = await SearchService.getSimilarContent(
      contentId,
      parseInt(limit as string)
    );

    res.json({
      success: true,
      data: similarContent
    });
  } catch (error) {
    console.error('Similar content error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get similar content'
    });
  }
});

// Get search suggestions
router.get('/suggestions', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { type = 'text', limit = 10 } = req.query;
    
    // Get cached suggestions
    const cacheKey = `suggestions:${type}:${limit}`;
    const cached = await redisClient.get(cacheKey);
    
    if (cached) {
      return res.json({
        success: true,
        data: JSON.parse(cached as string)
      });
    }

    // Generate basic suggestions based on popular searches
    const suggestions = await generateBasicSuggestions(
      type as 'text' | 'image' | 'audio' | 'multimodal',
      parseInt(limit as string)
    );

    // Cache suggestions for 1 hour
    await redisClient.setex(cacheKey, 3600, JSON.stringify(suggestions));

    res.json({
      success: true,
      data: suggestions
    });
  } catch (error) {
    console.error('Suggestions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get suggestions'
    });
  }
});

// Get search history
router.get('/history', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    
    const { SearchHistoryModel } = await import('../models/SearchHistory.js');
    const history = await SearchHistoryModel.findByUser(
      req.user!.id,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Search history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get search history'
    });
  }
});

// Delete search history
router.delete('/history/:historyId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { historyId } = req.params;
    
    const { SearchHistoryModel } = await import('../models/SearchHistory.js');
    const deleted = await SearchHistoryModel.delete(historyId);
    
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Search history not found'
      });
    }

    res.json({
      success: true,
      message: 'Search history deleted successfully'
    });
  } catch (error) {
    console.error('Delete search history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete search history'
    });
  }
});

// Clear all search history for user
router.delete('/history', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { SearchHistoryModel } = await import('../models/SearchHistory.js');
    await SearchHistoryModel.deleteByUser(req.user!.id);

    res.json({
      success: true,
      message: 'All search history cleared successfully'
    });
  } catch (error) {
    console.error('Clear search history error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear search history'
    });
  }
});

export default router;