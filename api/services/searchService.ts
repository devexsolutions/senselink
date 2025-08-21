import qdrantClient from '../config/qdrant.js';
import { searchVectors, insertVector } from '../config/qdrant.js';
import { AIService, EmbeddingResult } from './aiService.js';
import { ContentModel, Content } from '../models/Content.js';
import { SearchHistoryModel } from '../models/SearchHistory.js';
import { redisClient } from '../config/redis.js';

export interface SearchQuery {
  text?: string;
  filePath?: string;
  fileType?: 'image' | 'audio' | 'video' | 'text';
  sensoryFilters?: {
    visual?: {
      colors?: string[];
      brightness?: { min: number; max: number };
      objects?: string[];
    };
    auditory?: {
      mood?: string;
      instruments?: string[];
      volume?: { min: number; max: number };
    };
    tactile?: {
      texture?: string;
      temperature?: string;
      hardness?: string;
    };
  };
  tags?: string[];
  limit?: number;
  threshold?: number;
}

export interface SearchResult {
  content: Content;
  score: number;
  relevance: string;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  searchTime: number;
  queryType: string;
  suggestions?: string[];
}

export class SearchService {
  // Main search function
  static async search(
    query: SearchQuery,
    userId: string
  ): Promise<SearchResponse> {
    const startTime = Date.now();
    
    try {
      // Determine query type
      const queryType = this.determineQueryType(query);
      
      // Generate search embedding
      const embedding = await this.generateSearchEmbedding(query, queryType);
      
      // Perform vector search
      const vectorResults = await this.performVectorSearch(embedding, query, queryType);
      
      // Apply additional filters
      const filteredResults = await this.applyFilters(vectorResults, query);
      
      // Enhance results with content data
      const enhancedResults = await this.enhanceResults(filteredResults);
      
      // Generate suggestions
      const suggestions = await this.generateSuggestions(query, enhancedResults);
      
      const searchTime = Date.now() - startTime;
      
      // Save search history
      await this.saveSearchHistory({
        userId,
        query,
        queryType,
        results: enhancedResults,
        searchTime
      });
      
      return {
        results: enhancedResults,
        total: enhancedResults.length,
        searchTime,
        queryType,
        suggestions
      };
    } catch (error) {
      console.error('Search error:', error);
      throw new Error('Search failed');
    }
  }
  
  // Determine the type of search query
  private static determineQueryType(query: SearchQuery): string {
    if (query.filePath) {
      return query.fileType || 'multimodal';
    }
    if (query.text) {
      return 'text';
    }
    if (query.sensoryFilters) {
      return 'multimodal';
    }
    return 'text';
  }
  
  // Generate search embedding based on query type
  private static async generateSearchEmbedding(
    query: SearchQuery,
    queryType: string
  ): Promise<EmbeddingResult> {
    switch (queryType) {
      case 'text':
        if (!query.text) throw new Error('Text query required');
        return AIService.generateTextEmbedding(query.text);
        
      case 'image':
        if (!query.filePath) throw new Error('Image file required');
        return AIService.generateImageEmbedding(query.filePath);
        
      case 'audio':
        if (!query.filePath) throw new Error('Audio file required');
        return AIService.generateAudioEmbedding(query.filePath);
        
      case 'multimodal':
        // For multimodal, combine available embeddings
        let textEmb, imageEmb, audioEmb;
        
        if (query.text) {
          textEmb = (await AIService.generateTextEmbedding(query.text)).embedding;
        }
        
        if (query.filePath) {
          if (query.fileType === 'image') {
            imageEmb = (await AIService.generateImageEmbedding(query.filePath)).embedding;
          } else if (query.fileType === 'audio') {
            audioEmb = (await AIService.generateAudioEmbedding(query.filePath)).embedding;
          }
        }
        
        return AIService.generateMultimodalEmbedding(textEmb, imageEmb, audioEmb);
        
      default:
        throw new Error('Unsupported query type');
    }
  }
  
  // Perform vector similarity search in Qdrant
  private static async performVectorSearch(
    embedding: EmbeddingResult,
    query: SearchQuery,
    queryType: string
  ): Promise<any[]> {
    const limit = query.limit || 20;
    const threshold = query.threshold || 0.7;
    
    // Determine which collection to search
    let collectionName;
    switch (queryType) {
      case 'text':
        collectionName = 'TEXT_EMBEDDINGS';
        break;
      case 'image':
        collectionName = 'IMAGE_EMBEDDINGS';
        break;
      case 'audio':
        collectionName = 'AUDIO_EMBEDDINGS';
        break;
      case 'multimodal':
        collectionName = 'MULTIMODAL_EMBEDDINGS';
        break;
      default:
        collectionName = 'MULTIMODAL_EMBEDDINGS';
    }
    
    return searchVectors(collectionName, embedding.embedding, limit, threshold);
  }
  
  // Apply additional filters to search results
  private static async applyFilters(
    vectorResults: any[],
    query: SearchQuery
  ): Promise<any[]> {
    let filteredResults = vectorResults;
    
    // Apply tag filters
    if (query.tags && query.tags.length > 0) {
      filteredResults = filteredResults.filter(result => {
        const contentTags = result.payload?.tags || [];
        return query.tags!.some(tag => contentTags.includes(tag));
      });
    }
    
    // Apply sensory filters
    if (query.sensoryFilters) {
      filteredResults = filteredResults.filter(result => {
        return this.matchesSensoryFilters(result.payload, query.sensoryFilters!);
      });
    }
    
    return filteredResults;
  }
  
  // Check if content matches sensory filters
  private static matchesSensoryFilters(
    contentPayload: any,
    sensoryFilters: any
  ): boolean {
    const sensoryAttrs = contentPayload?.sensory_attributes || {};
    
    // Visual filters
    if (sensoryFilters.visual) {
      const visual = sensoryAttrs.visual || {};
      
      if (sensoryFilters.visual.colors) {
        const hasMatchingColor = sensoryFilters.visual.colors.some((color: string) =>
          visual.colors?.includes(color)
        );
        if (!hasMatchingColor) return false;
      }
      
      if (sensoryFilters.visual.brightness) {
        const brightness = visual.brightness || 50;
        if (brightness < sensoryFilters.visual.brightness.min ||
            brightness > sensoryFilters.visual.brightness.max) {
          return false;
        }
      }
      
      if (sensoryFilters.visual.objects) {
        const hasMatchingObject = sensoryFilters.visual.objects.some((obj: string) =>
          visual.objects?.includes(obj)
        );
        if (!hasMatchingObject) return false;
      }
    }
    
    // Auditory filters
    if (sensoryFilters.auditory) {
      const auditory = sensoryAttrs.auditory || {};
      
      if (sensoryFilters.auditory.mood && auditory.mood !== sensoryFilters.auditory.mood) {
        return false;
      }
      
      if (sensoryFilters.auditory.instruments) {
        const hasMatchingInstrument = sensoryFilters.auditory.instruments.some((inst: string) =>
          auditory.instruments?.includes(inst)
        );
        if (!hasMatchingInstrument) return false;
      }
      
      if (sensoryFilters.auditory.volume) {
        const volume = auditory.volume || 50;
        if (volume < sensoryFilters.auditory.volume.min ||
            volume > sensoryFilters.auditory.volume.max) {
          return false;
        }
      }
    }
    
    // Tactile filters
    if (sensoryFilters.tactile) {
      const tactile = sensoryAttrs.tactile || {};
      
      if (sensoryFilters.tactile.texture && tactile.texture !== sensoryFilters.tactile.texture) {
        return false;
      }
      
      if (sensoryFilters.tactile.temperature && tactile.temperature !== sensoryFilters.tactile.temperature) {
        return false;
      }
      
      if (sensoryFilters.tactile.hardness && tactile.hardness !== sensoryFilters.tactile.hardness) {
        return false;
      }
    }
    
    return true;
  }
  
  // Enhance results with full content data
  private static async enhanceResults(vectorResults: any[]): Promise<SearchResult[]> {
    const enhancedResults: SearchResult[] = [];
    
    for (const result of vectorResults) {
      const contentId = result.id || result.payload?.content_id;
      if (!contentId) continue;
      
      const content = await ContentModel.findById(contentId);
      if (!content) continue;
      
      enhancedResults.push({
        content,
        score: result.score,
        relevance: this.calculateRelevance(result.score)
      });
    }
    
    return enhancedResults;
  }
  
  // Calculate relevance description based on score
  private static calculateRelevance(score: number): string {
    if (score >= 0.9) return 'Muy alta';
    if (score >= 0.8) return 'Alta';
    if (score >= 0.7) return 'Media';
    if (score >= 0.6) return 'Baja';
    return 'Muy baja';
  }
  
  // Generate search suggestions
  private static async generateSuggestions(
    query: SearchQuery,
    results: SearchResult[]
  ): Promise<string[]> {
    const suggestions: string[] = [];
    
    // Extract tags from top results
    const topTags = new Set<string>();
    results.slice(0, 5).forEach(result => {
      result.content.tags.forEach(tag => topTags.add(tag));
    });
    
    // Add tag-based suggestions
    Array.from(topTags).slice(0, 3).forEach(tag => {
      suggestions.push(`Buscar por: ${tag}`);
    });
    
    // Add type-based suggestions
    if (query.text && !query.filePath) {
      suggestions.push('Prueba con una imagen similar');
      suggestions.push('Busca contenido de audio relacionado');
    }
    
    return suggestions;
  }
  
  // Save search history
  private static async saveSearchHistory(data: {
    userId: string;
    query: SearchQuery;
    queryType: string;
    results: SearchResult[];
    searchTime: number;
  }): Promise<void> {
    try {
      await SearchHistoryModel.create({
        user_id: data.userId,
        query_text: data.query.text,
        query_type: data.queryType as any,
        query_metadata: {
          file_path: data.query.filePath,
          file_type: data.query.fileType,
          sensory_filters: data.query.sensoryFilters,
          search_parameters: {
            limit: data.query.limit,
            threshold: data.query.threshold
          }
        },
        results_count: data.results.length,
        results_ids: data.results.map(r => r.content.id),
        search_duration_ms: data.searchTime
      });
    } catch (error) {
      console.error('Error saving search history:', error);
      // Don't throw error, as search should still work
    }
  }
  
  // Get similar content
  static async getSimilarContent(
    contentId: string,
    limit: number = 10
  ): Promise<SearchResult[]> {
    try {
      const content = await ContentModel.findById(contentId);
      if (!content || !content.embedding_vector) {
        throw new Error('Content not found or no embedding available');
      }
      
      // Determine collection based on content type
      let collectionName;
      switch (content.file_type) {
        case 'image':
          collectionName = 'IMAGE_EMBEDDINGS';
          break;
        case 'audio':
          collectionName = 'AUDIO_EMBEDDINGS';
          break;
        case 'text':
          collectionName = 'TEXT_EMBEDDINGS';
          break;
        default:
          collectionName = 'MULTIMODAL_EMBEDDINGS';
      }
      
      const vectorResults = await searchVectors(
        collectionName,
        content.embedding_vector,
        limit + 1, // +1 to exclude the original content
        0.5
      );
      
      // Filter out the original content and enhance results
      const filteredResults = vectorResults.filter(result => result.id !== contentId);
      return this.enhanceResults(filteredResults.slice(0, limit));
    } catch (error) {
      console.error('Error getting similar content:', error);
      throw new Error('Failed to get similar content');
    }
  }
  
  // Cache search results
  static async cacheSearchResults(
    queryHash: string,
    results: SearchResponse,
    ttl: number = 300 // 5 minutes
  ): Promise<void> {
    try {
      await redisClient.set(
        `search:${queryHash}`,
        JSON.stringify(results),
{ EX: ttl }
      );
    } catch (error) {
      console.error('Error caching search results:', error);
    }
  }
  
  // Get cached search results
  static async getCachedSearchResults(queryHash: string): Promise<SearchResponse | null> {
    try {
      const cached = await redisClient.get(`search:${queryHash}`);
      return cached ? JSON.parse(cached.toString()) : null;
    } catch (error) {
      console.error('Error getting cached search results:', error);
      return null;
    }
  }
}