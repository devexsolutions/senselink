import { query } from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export interface Content {
  id: string;
  title: string;
  description: string;
  file_path: string;
  file_type: 'image' | 'audio' | 'video' | 'text';
  file_size: number;
  mime_type: string;
  metadata: any;
  tags: string[];
  sensory_attributes: {
    visual?: {
      colors: string[];
      brightness: number;
      contrast: number;
      objects: string[];
    };
    auditory?: {
      volume: number;
      frequency_range: string;
      instruments: string[];
      mood: string;
    };
    tactile?: {
      texture: string;
      temperature: string;
      hardness: string;
      weight: string;
    };
  };
  embedding_vector?: number[];
  uploaded_by: string;
  is_public: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateContentData {
  title: string;
  description: string;
  file_path: string;
  file_type: 'image' | 'audio' | 'video' | 'text';
  file_size: number;
  mime_type: string;
  metadata?: any;
  tags?: string[];
  sensory_attributes?: any;
  embedding_vector?: number[];
  uploaded_by: string;
  is_public?: boolean;
}

export interface UpdateContentData {
  title?: string;
  description?: string;
  tags?: string[];
  sensory_attributes?: any;
  embedding_vector?: number[];
  is_public?: boolean;
}

export interface ContentSearchFilters {
  file_type?: string;
  tags?: string[];
  uploaded_by?: string;
  is_public?: boolean;
  sensory_filters?: {
    visual?: any;
    auditory?: any;
    tactile?: any;
  };
}

export class ContentModel {
  // Create new content
  static async create(contentData: CreateContentData): Promise<Content> {
    const {
      title,
      description,
      file_path,
      file_type,
      file_size,
      mime_type,
      metadata = {},
      tags = [],
      sensory_attributes = {},
      embedding_vector = null,
      uploaded_by,
      is_public = false
    } = contentData;
    
    const id = uuidv4();
    
    const result = await query(
      `INSERT INTO content (
        id, title, description, file_path, file_type, file_size, mime_type,
        metadata, tags, sensory_attributes, embedding_vector, uploaded_by,
        is_public, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW())
      RETURNING *`,
      [
        id, title, description, file_path, file_type, file_size, mime_type,
        JSON.stringify(metadata), tags, JSON.stringify(sensory_attributes),
        embedding_vector, uploaded_by, is_public
      ]
    );
    
    return result.rows[0];
  }
  
  // Find content by ID
  static async findById(id: string): Promise<Content | null> {
    const result = await query(
      'SELECT * FROM content WHERE id = $1',
      [id]
    );
    
    return result.rows[0] || null;
  }
  
  // Update content
  static async update(id: string, updateData: UpdateContentData): Promise<Content | null> {
    const fields = [];
    const values = [];
    let paramCount = 1;
    
    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined) {
        if (key === 'sensory_attributes') {
          fields.push(`${key} = $${paramCount}`);
          values.push(JSON.stringify(value));
        } else {
          fields.push(`${key} = $${paramCount}`);
          values.push(value);
        }
        paramCount++;
      }
    }
    
    if (fields.length === 0) {
      throw new Error('No fields to update');
    }
    
    fields.push(`updated_at = NOW()`);
    values.push(id);
    
    const result = await query(
      `UPDATE content SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );
    
    return result.rows[0] || null;
  }
  
  // Delete content
  static async delete(id: string): Promise<boolean> {
    const result = await query(
      'DELETE FROM content WHERE id = $1',
      [id]
    );
    
    return result.rowCount > 0;
  }
  
  // Search content with filters
  static async search(
    filters: ContentSearchFilters,
    page: number = 1,
    limit: number = 10
  ): Promise<{ content: Content[], total: number }> {
    const offset = (page - 1) * limit;
    let whereConditions = [];
    let values = [];
    let paramCount = 1;
    
    if (filters.file_type) {
      whereConditions.push(`file_type = $${paramCount}`);
      values.push(filters.file_type);
      paramCount++;
    }
    
    if (filters.uploaded_by) {
      whereConditions.push(`uploaded_by = $${paramCount}`);
      values.push(filters.uploaded_by);
      paramCount++;
    }
    
    if (filters.is_public !== undefined) {
      whereConditions.push(`is_public = $${paramCount}`);
      values.push(filters.is_public);
      paramCount++;
    }
    
    if (filters.tags && filters.tags.length > 0) {
      whereConditions.push(`tags && $${paramCount}`);
      values.push(filters.tags);
      paramCount++;
    }
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    
    const [contentResult, countResult] = await Promise.all([
      query(
        `SELECT * FROM content ${whereClause} ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`,
        [...values, limit, offset]
      ),
      query(
        `SELECT COUNT(*) FROM content ${whereClause}`,
        values
      )
    ]);
    
    return {
      content: contentResult.rows,
      total: parseInt(countResult.rows[0].count)
    };
  }
  
  // Get content by user
  static async findByUser(
    userId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ content: Content[], total: number }> {
    const offset = (page - 1) * limit;
    
    const [contentResult, countResult] = await Promise.all([
      query(
        'SELECT * FROM content WHERE uploaded_by = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3',
        [userId, limit, offset]
      ),
      query(
        'SELECT COUNT(*) FROM content WHERE uploaded_by = $1',
        [userId]
      )
    ]);
    
    return {
      content: contentResult.rows,
      total: parseInt(countResult.rows[0].count)
    };
  }
  
  // Get public content
  static async findPublic(
    page: number = 1,
    limit: number = 10
  ): Promise<{ content: Content[], total: number }> {
    const offset = (page - 1) * limit;
    
    const [contentResult, countResult] = await Promise.all([
      query(
        'SELECT * FROM content WHERE is_public = true ORDER BY created_at DESC LIMIT $1 OFFSET $2',
        [limit, offset]
      ),
      query(
        'SELECT COUNT(*) FROM content WHERE is_public = true'
      )
    ]);
    
    return {
      content: contentResult.rows,
      total: parseInt(countResult.rows[0].count)
    };
  }
  
  // Get content statistics
  static async getStats(): Promise<any> {
    const result = await query(`
      SELECT 
        COUNT(*) as total_content,
        COUNT(CASE WHEN file_type = 'image' THEN 1 END) as image_count,
        COUNT(CASE WHEN file_type = 'audio' THEN 1 END) as audio_count,
        COUNT(CASE WHEN file_type = 'video' THEN 1 END) as video_count,
        COUNT(CASE WHEN file_type = 'text' THEN 1 END) as text_count,
        COUNT(CASE WHEN is_public = true THEN 1 END) as public_content,
        COUNT(CASE WHEN is_public = false THEN 1 END) as private_content,
        AVG(file_size) as avg_file_size,
        SUM(file_size) as total_storage_used
      FROM content
    `);
    
    return result.rows[0];
  }
}