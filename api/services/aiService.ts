import OpenAI from 'openai';
import { HfInference } from '@huggingface/inference';
import fs from 'fs';
import path from 'path';

// Initialize AI clients
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const hf = new HfInference(process.env.HUGGING_FACE_API_KEY);

export interface EmbeddingResult {
  embedding: number[];
  model: string;
  dimensions: number;
}

export interface ImageAnalysisResult {
  objects: string[];
  colors: string[];
  brightness: number;
  contrast: number;
  description: string;
  tags: string[];
}

export interface AudioAnalysisResult {
  transcription?: string;
  mood: string;
  instruments: string[];
  genre?: string;
  tempo?: string;
  volume: number;
  frequency_range: string;
  tags: string[];
}

export interface TextAnalysisResult {
  sentiment: string;
  topics: string[];
  keywords: string[];
  language: string;
  summary: string;
  tags: string[];
}

export class AIService {
  // Generate text embeddings using OpenAI
  static async generateTextEmbedding(text: string): Promise<EmbeddingResult> {
    try {
      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: text,
      });

      return {
        embedding: response.data[0].embedding,
        model: 'text-embedding-3-small',
        dimensions: response.data[0].embedding.length
      };
    } catch (error) {
      console.error('Error generating text embedding:', error);
      throw new Error('Failed to generate text embedding');
    }
  }

  // Generate image embeddings using Hugging Face
  static async generateImageEmbedding(imagePath: string): Promise<EmbeddingResult> {
    try {
      const imageBuffer = fs.readFileSync(imagePath);
      
      const response = await hf.featureExtraction({
        inputs: imageBuffer.toString('base64'),
        model: 'sentence-transformers/clip-ViT-B-32'
      });

      const embedding = Array.isArray(response) ? response : [response];
      
      return {
        embedding: embedding.flat().map(Number),
        model: 'clip-ViT-B-32',
        dimensions: embedding.flat().length
      };
    } catch (error) {
      console.error('Error generating image embedding:', error);
      throw new Error('Failed to generate image embedding');
    }
  }

  // Generate audio embeddings using Hugging Face
  static async generateAudioEmbedding(audioPath: string): Promise<EmbeddingResult> {
    try {
      const audioBuffer = fs.readFileSync(audioPath);
      
      const response = await hf.featureExtraction({
        inputs: audioBuffer.toString('base64'),
        model: 'facebook/wav2vec2-base-960h'
      });

      const embedding = Array.isArray(response) ? response : [response];
      
      return {
        embedding: embedding.flat().map(Number),
        model: 'wav2vec2-base-960h',
        dimensions: embedding.flat().length
      };
    } catch (error) {
      console.error('Error generating audio embedding:', error);
      throw new Error('Failed to generate audio embedding');
    }
  }

  // Analyze image content using OpenAI Vision
  static async analyzeImage(imagePath: string): Promise<ImageAnalysisResult> {
    try {
      const imageBuffer = fs.readFileSync(imagePath);
      const base64Image = imageBuffer.toString('base64');
      const mimeType = this.getMimeType(imagePath);

      const response = await openai.chat.completions.create({
        model: 'gpt-4-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Analyze this image and provide:
1. Objects detected
2. Dominant colors
3. Brightness level (0-100)
4. Contrast level (0-100)
5. Description
6. Relevant tags

Respond in JSON format with keys: objects, colors, brightness, contrast, description, tags`
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`
                }
              }
            ]
          }
        ],
        max_tokens: 500
      });

      const analysis = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        objects: analysis.objects || [],
        colors: analysis.colors || [],
        brightness: analysis.brightness || 50,
        contrast: analysis.contrast || 50,
        description: analysis.description || '',
        tags: analysis.tags || []
      };
    } catch (error) {
      console.error('Error analyzing image:', error);
      throw new Error('Failed to analyze image');
    }
  }

  // Analyze audio content
  static async analyzeAudio(audioPath: string): Promise<AudioAnalysisResult> {
    try {
      // Transcribe audio using OpenAI Whisper
      const audioBuffer = fs.readFileSync(audioPath);
      const transcription = await openai.audio.transcriptions.create({
        file: new File([audioBuffer], path.basename(audioPath)),
        model: 'whisper-1',
      });

      // Analyze transcription for mood and content
      const analysisResponse = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'user',
            content: `Analyze this audio transcription and provide:
1. Mood/emotion
2. Possible instruments (if music)
3. Genre (if music)
4. Tempo (slow/medium/fast)
5. Estimated volume level (0-100)
6. Frequency range (low/medium/high)
7. Relevant tags

Transcription: "${transcription.text}"

Respond in JSON format with keys: mood, instruments, genre, tempo, volume, frequency_range, tags`
          }
        ],
        max_tokens: 300
      });

      const analysis = JSON.parse(analysisResponse.choices[0].message.content || '{}');
      
      return {
        transcription: transcription.text,
        mood: analysis.mood || 'neutral',
        instruments: analysis.instruments || [],
        genre: analysis.genre,
        tempo: analysis.tempo,
        volume: analysis.volume || 50,
        frequency_range: analysis.frequency_range || 'medium',
        tags: analysis.tags || []
      };
    } catch (error) {
      console.error('Error analyzing audio:', error);
      throw new Error('Failed to analyze audio');
    }
  }

  // Analyze text content
  static async analyzeText(text: string): Promise<TextAnalysisResult> {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'user',
            content: `Analyze this text and provide:
1. Sentiment (positive/negative/neutral)
2. Main topics
3. Keywords
4. Language
5. Summary (max 100 words)
6. Relevant tags

Text: "${text}"

Respond in JSON format with keys: sentiment, topics, keywords, language, summary, tags`
          }
        ],
        max_tokens: 400
      });

      const analysis = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        sentiment: analysis.sentiment || 'neutral',
        topics: analysis.topics || [],
        keywords: analysis.keywords || [],
        language: analysis.language || 'unknown',
        summary: analysis.summary || '',
        tags: analysis.tags || []
      };
    } catch (error) {
      console.error('Error analyzing text:', error);
      throw new Error('Failed to analyze text');
    }
  }

  // Generate multimodal embedding by combining different modalities
  static async generateMultimodalEmbedding(
    textEmbedding?: number[],
    imageEmbedding?: number[],
    audioEmbedding?: number[]
  ): Promise<EmbeddingResult> {
    try {
      const embeddings = [];
      
      if (textEmbedding) embeddings.push(textEmbedding);
      if (imageEmbedding) embeddings.push(imageEmbedding);
      if (audioEmbedding) embeddings.push(audioEmbedding);
      
      if (embeddings.length === 0) {
        throw new Error('At least one embedding is required');
      }
      
      // Normalize embeddings to same dimension (take first 512 dimensions)
      const normalizedEmbeddings = embeddings.map(emb => 
        emb.slice(0, 512).concat(Array(Math.max(0, 512 - emb.length)).fill(0))
      );
      
      // Average the embeddings
      const multimodalEmbedding = new Array(512).fill(0);
      for (let i = 0; i < 512; i++) {
        let sum = 0;
        for (const emb of normalizedEmbeddings) {
          sum += emb[i] || 0;
        }
        multimodalEmbedding[i] = sum / normalizedEmbeddings.length;
      }
      
      return {
        embedding: multimodalEmbedding,
        model: 'multimodal-combined',
        dimensions: 512
      };
    } catch (error) {
      console.error('Error generating multimodal embedding:', error);
      throw new Error('Failed to generate multimodal embedding');
    }
  }

  // Helper function to get MIME type
  private static getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: { [key: string]: string } = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm'
    };
    
    return mimeTypes[ext] || 'application/octet-stream';
  }

  // Generate search query embedding for similarity search
  static async generateSearchEmbedding(
    query: string,
    queryType: 'text' | 'image' | 'audio' | 'multimodal'
  ): Promise<EmbeddingResult> {
    switch (queryType) {
      case 'text':
        return this.generateTextEmbedding(query);
      case 'image':
        return this.generateImageEmbedding(query);
      case 'audio':
        return this.generateAudioEmbedding(query);
      case 'multimodal':
        // For multimodal queries, we'll use text embedding as base
        return this.generateTextEmbedding(query);
      default:
        throw new Error('Unsupported query type');
    }
  }
}