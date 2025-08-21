import { query } from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export interface SearchHistory {
  id: string;
  user_id: string;
  query_text?: string;
  query_type: 'text' | 'image' | 'audio' | 'multimodal';
  query_metadata: {
    file_path?: string;
    file_type?: string;
    sensory_filters?: {
      visual?: any;
      auditory?: any;
      tactile?: any;
    };
    search_parameters?: any;
  };
  results_count: number;
  results_ids: string[];
  search_duration_ms: number;
  created_at: Date;
}

export interface CreateSearchHistoryData {
  user_id: string;
  query_text?: string;
  query_type: 'text' | 'image' | 'audio' | 'multimodal';
  query_metadata?: any;
  results_count: number;
  results_ids: string[];
  search_duration_ms: number;
}

export interface SearchHistoryFilters {
  user_id?: string;
  query_type?: string;
  date_from?: Date;
  date_to?: Date;
}

export class SearchHistoryModel {
  // Create new search history entry
  static async create(searchData: CreateSearchHistoryData): Promise<SearchHistory> {
    const {
      user_id,
      query_text = null,
      query_type,
      query_metadata = {},
      results_count,
      results_ids,
      search_duration_ms
    } = searchData;
    
    const id = uuidv4();
    
    const result = await query(
      `INSERT INTO search_history (
        id, user_id, query_text, query_type, query_metadata,
        results_count, results_ids, search_duration_ms, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
      RETURNING *`,
      [
        id, user_id, query_text, query_type, JSON.stringify(query_metadata),
        results_count, results_ids, search_duration_ms
      ]
    );
    
    return result.rows[0];
  }
  
  // Find search history by ID
  static async findById(id: string): Promise<SearchHistory | null> {
    const result = await query(
      'SELECT * FROM search_history WHERE id = $1',
      [id]
    );
    
    return result.rows[0] || null;
  }
  
  // Get user's search history
  static async findByUser(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ searches: SearchHistory[], total: number }> {
    const offset = (page - 1) * limit;
    
    const [searchResult, countResult] = await Promise.all([
      query(
        'SELECT * FROM search_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
        [userId, limit, offset]
      ),
      query(
        'SELECT COUNT(*) FROM search_history WHERE user_id = $1',
        [userId]
      )
    ]);
    
    return {
      searches: searchResult.rows,
      total: parseInt(countResult.rows[0].count)
    };
  }
  
  // Search history with filters
  static async search(
    filters: SearchHistoryFilters,
    page: number = 1,
    limit: number = 20
  ): Promise<{ searches: SearchHistory[], total: number }> {
    const offset = (page - 1) * limit;
    let whereConditions = [];
    let values = [];
    let paramCount = 1;
    
    if (filters.user_id) {
      whereConditions.push(`user_id = $${paramCount}`);
      values.push(filters.user_id);
      paramCount++;
    }
    
    if (filters.query_type) {
      whereConditions.push(`query_type = $${paramCount}`);
      values.push(filters.query_type);
      paramCount++;
    }
    
    if (filters.date_from) {
      whereConditions.push(`created_at >= $${paramCount}`);
      values.push(filters.date_from);
      paramCount++;
    }
    
    if (filters.date_to) {
      whereConditions.push(`created_at <= $${paramCount}`);
      values.push(filters.date_to);
      paramCount++;
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    const [searchResult, countResult] = await Promise.all([
      query(
        `SELECT * FROM search_history ${whereClause} ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`,
        [...values, limit, offset]
      ),
      query(
        `SELECT COUNT(*) FROM search_history ${whereClause}`,
        values
      )
    ]);
    
    return {
      searches: searchResult.rows,
      total: parseInt(countResult.rows[0].count)
    };
  }
  
  // Delete search history entry
  static async delete(id: string): Promise<boolean> {
    const result = await query(
      'DELETE FROM search_history WHERE id = $1',
      [id]
    );
    
    return result.rowCount > 0;
  }
  
  // Delete user's search history
  static async deleteByUser(userId: string): Promise<number> {
    const result = await query(
      'DELETE FROM search_history WHERE user_id = $1',
      [userId]
    );
    
    return result.rowCount;
  }
  
  // Get search statistics
  static async getStats(): Promise<any> {
    const result = await query(`
      SELECT 
        COUNT(*) as total_searches,
        COUNT(CASE WHEN query_type = 'text' THEN 1 END) as text_searches,
        COUNT(CASE WHEN query_type = 'image' THEN 1 END) as image_searches,
        COUNT(CASE WHEN query_type = 'audio' THEN 1 END) as audio_searches,
        COUNT(CASE WHEN query_type = 'multimodal' THEN 1 END) as multimodal_searches,
        AVG(results_count) as avg_results_per_search,
        AVG(search_duration_ms) as avg_search_duration_ms,
        COUNT(DISTINCT user_id) as unique_users_searched
      FROM search_history
    `);
    
    return result.rows[0];
  }
  
  // Get user search statistics
  static async getUserStats(userId: string): Promise<any> {
    const result = await query(`
      SELECT 
        COUNT(*) as total_searches,
        COUNT(CASE WHEN query_type = 'text' THEN 1 END) as text_searches,
        COUNT(CASE WHEN query_type = 'image' THEN 1 END) as image_searches,
        COUNT(CASE WHEN query_type = 'audio' THEN 1 END) as audio_searches,
        COUNT(CASE WHEN query_type = 'multimodal' THEN 1 END) as multimodal_searches,
        AVG(results_count) as avg_results_per_search,
        AVG(search_duration_ms) as avg_search_duration_ms,
        MAX(created_at) as last_search_date
      FROM search_history
      WHERE user_id = $1
    `, [userId]);
    
    return result.rows[0];
  }
  
  // Get popular search terms
  static async getPopularSearchTerms(limit: number = 10): Promise<any[]> {
    const result = await query(`
      SELECT 
        query_text,
        COUNT(*) as search_count,
        COUNT(DISTINCT user_id) as unique_users
      FROM search_history
      WHERE query_text IS NOT NULL AND query_text != ''
      GROUP BY query_text
      ORDER BY search_count DESC
      LIMIT $1
    `, [limit]);
    
    return result.rows;
  }
}