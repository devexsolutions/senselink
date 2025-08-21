import { query } from '../config/database.js';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: 'basic' | 'premium' | 'admin';
  subscription_plan: 'free' | 'basic' | 'premium';
  search_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserData {
  email: string;
  password: string;
  name: string;
  role?: 'basic' | 'premium' | 'admin';
  subscription_plan?: 'free' | 'basic' | 'premium';
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  role?: 'basic' | 'premium' | 'admin';
  subscription_plan?: 'free' | 'basic' | 'premium';
  password_hash?: string;
}

export class UserModel {
  // Create a new user
  static async create(userData: CreateUserData): Promise<User> {
    const { email, password, name, role = 'basic', subscription_plan = 'free' } = userData;
    
    // Hash password
    const saltRounds = 12;
    const password_hash = await bcrypt.hash(password, saltRounds);
    
    const id = uuidv4();
    
    const result = await query(
      `INSERT INTO users (id, email, password_hash, name, role, subscription_plan, search_count, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
       RETURNING *`,
      [id, email, password_hash, name, role, subscription_plan, 0]
    );
    
    return result.rows[0];
  }
  
  // Find user by email
  static async findByEmail(email: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    
    return result.rows[0] || null;
  }
  
  // Find user by ID
  static async findById(id: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    
    return result.rows[0] || null;
  }
  
  // Update user
  static async update(id: string, updateData: UpdateUserData): Promise<User | null> {
    const fields = [];
    const values = [];
    let paramCount = 1;
    
    for (const [key, value] of Object.entries(updateData)) {
      if (value !== undefined) {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }
    
    if (fields.length === 0) {
      throw new Error('No fields to update');
    }
    
    fields.push(`updated_at = NOW()`);
    values.push(id);
    
    const result = await query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );
    
    return result.rows[0] || null;
  }
  
  // Delete user
  static async delete(id: string): Promise<boolean> {
    const result = await query(
      'DELETE FROM users WHERE id = $1',
      [id]
    );
    
    return result.rowCount > 0;
  }
  
  // Verify password
  static async verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }
  
  // Get all users (admin only)
  static async findAll(page: number = 1, limit: number = 10): Promise<{ users: User[], total: number }> {
    const offset = (page - 1) * limit;
    
    const [usersResult, countResult] = await Promise.all([
      query(
        'SELECT * FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2',
        [limit, offset]
      ),
      query('SELECT COUNT(*) FROM users')
    ]);
    
    return {
      users: usersResult.rows,
      total: parseInt(countResult.rows[0].count)
    };
  }
  
  // Increment search count
  static async incrementSearchCount(id: string): Promise<void> {
    await query(
      'UPDATE users SET search_count = search_count + 1, updated_at = NOW() WHERE id = $1',
      [id]
    );
  }
  
  // Get user statistics
  static async getStats(): Promise<any> {
    const result = await query(`
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN role = 'basic' THEN 1 END) as basic_users,
        COUNT(CASE WHEN role = 'premium' THEN 1 END) as premium_users,
        COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_users,
        COUNT(CASE WHEN subscription_plan = 'free' THEN 1 END) as free_users,
        COUNT(CASE WHEN subscription_plan = 'basic' THEN 1 END) as basic_plan_users,
        COUNT(CASE WHEN subscription_plan = 'premium' THEN 1 END) as premium_plan_users,
        AVG(search_count) as avg_searches_per_user
      FROM users
    `);
    
    return result.rows[0];
  }
}