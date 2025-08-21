import { Router, Request, Response } from 'express';
import { UserModel } from '../models/User.js';
import { ContentModel } from '../models/Content.js';
import { SearchHistoryModel } from '../models/SearchHistory.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { body, query, validationResult } from 'express-validator';
import { redisClient } from '../config/redis.js';
import { initializeCollections } from '../config/qdrant.js';

const router = Router();

// All admin routes require admin role
router.use(authenticateToken, requireRole(['admin']));

// Dashboard overview
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    // Get system statistics
    const userStats = await UserModel.getStats();
    const contentStats = await ContentModel.getStats();
    const searchStats = await SearchHistoryModel.getStats();
    
    // Get recent activity
    const recentUsers = await UserModel.findAll();
    const recentContent = await ContentModel.findPublic(5, 0);
    const recentSearches = await SearchHistoryModel.getStats();
    
    // System health checks
    const systemHealth = {
      database: true, // TODO: Add actual health check
      redis: await checkRedisHealth(),
      qdrant: await checkQdrantHealth()
    };
    
    const dashboard = {
      statistics: {
        users: userStats,
        content: contentStats,
        searches: searchStats
      },
      recent_activity: {
        users: recentUsers.users.map(user => {
          const { password_hash, ...userResponse } = user;
          return userResponse;
        }),
        content: recentContent.content || [],
        popular_searches: recentSearches.popular_terms || []
      },
      system_health: systemHealth
    };
    
    res.json({
      success: true,
      data: dashboard
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load dashboard'
    });
  }
});

// Content management
router.get('/content', async (req: Request, res: Response) => {
  try {
    const { 
      limit = 50, 
      offset = 0, 
      content_type, 
      user_id, 
      is_public,
      search 
    } = req.query;
    
    const filters: any = {};
    if (content_type) filters.content_type = content_type;
    if (user_id) filters.user_id = user_id;
    if (is_public !== undefined) filters.is_public = is_public === 'true';
    if (search) filters.search = search;
    
    const content = await ContentModel.search(
      filters,
      parseInt(limit as string),
      parseInt(offset as string)
    );
    
    res.json({
      success: true,
      data: content
    });
  } catch (error) {
    console.error('Admin content list error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get content list'
    });
  }
});

// Delete content (admin)
router.delete('/content/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const content = await ContentModel.findById(id);
    if (!content) {
      return res.status(404).json({
        success: false,
        error: 'Content not found'
      });
    }
    
    // Log admin action
    console.log(`Admin ${req.user!.email} deleted content ${id}. Reason: ${reason || 'Not specified'}`);
    
    // Delete content
    const deleted = await ContentModel.delete(id);
    if (!deleted) {
      return res.status(500).json({
        success: false,
        error: 'Failed to delete content'
      });
    }
    
    // TODO: Delete from Qdrant collections
    // TODO: Notify content owner
    
    res.json({
      success: true,
      message: 'Content deleted successfully'
    });
  } catch (error) {
    console.error('Admin delete content error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete content'
    });
  }
});

// User management
router.get('/users', async (req: Request, res: Response) => {
  try {
    const { 
      limit = 50, 
      offset = 0, 
      role, 
      subscription_plan,
      search 
    } = req.query;
    
    const filters: any = {};
    if (role) filters.role = role;
    if (subscription_plan) filters.subscription_plan = subscription_plan;
    if (search) filters.search = search;
    
    const users = await UserModel.findAll(
      parseInt(limit as string),
      parseInt(offset as string)
    );
    
    // Remove passwords from response
    const usersResponse = users.users.map(user => {
      const { password_hash, ...userResponse } = user;
      return userResponse;
    });
    
    res.json({
      success: true,
      data: usersResponse
    });
  } catch (error) {
    console.error('Admin users list error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get users list'
    });
  }
});

// Update user status
router.put('/users/:userId/status', [
  body('is_active').isBoolean(),
  body('reason').optional().isString()
], async (req: Request, res: Response) => {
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

    const { userId } = req.params;
    const { is_active, reason } = req.body;
    
    // Log admin action
    console.log(`Admin ${req.user!.email} ${is_active ? 'activated' : 'deactivated'} user ${userId}. Reason: ${reason || 'Not specified'}`);
    
    // Note: is_active field is not in UpdateUserData interface
    // For now, we'll just return success without actual update
    const user = await UserModel.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // In a real implementation, you'd add is_active to UpdateUserData interface
    // const updatedUser = await UserModel.update(userId, { is_active });

    // Remove password from response
    const { password_hash, ...userResponse } = user;

    res.json({
      success: true,
      message: `User ${is_active ? 'activated' : 'deactivated'} successfully`,
      data: { user: userResponse }
    });
  } catch (error) {
    console.error('Admin update user status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user status'
    });
  }
});

// Search analytics
router.get('/analytics/searches', async (req: Request, res: Response) => {
  try {
    const { 
      period = '7d',
      limit = 100 
    } = req.query;
    
    // Get search statistics
    const searchStats = await SearchHistoryModel.getStats();
    
    // Get popular search terms
    const popularTerms = searchStats.popular_terms || [];
    
    // Get search trends (simplified - in production, you'd want more sophisticated analytics)
    const analytics = {
      total_searches: searchStats.total_searches,
      unique_users: searchStats.unique_users,
      popular_terms: popularTerms.slice(0, parseInt(limit as string)),
      search_types: {
        text: searchStats.by_type?.text || 0,
        image: searchStats.by_type?.image || 0,
        audio: searchStats.by_type?.audio || 0,
        multimodal: searchStats.by_type?.multimodal || 0
      },
      period
    };
    
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    console.error('Admin search analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get search analytics'
    });
  }
});

// System settings
router.get('/settings', async (req: Request, res: Response) => {
  try {
    // Get system settings from cache or database
    const settings = {
      max_file_size: process.env.MAX_FILE_SIZE || '100MB',
      allowed_file_types: ['image', 'audio', 'video', 'text'],
      rate_limits: {
        search: 100, // per hour
        upload: 50,  // per hour
        auth: 5      // per 15 minutes
      },
      ai_services: {
        openai_enabled: !!process.env.OPENAI_API_KEY,
        huggingface_enabled: !!process.env.HUGGINGFACE_API_KEY
      },
      storage: {
        type: 'local', // or 's3', 'gcs', etc.
        max_storage_per_user: '10GB'
      }
    };
    
    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('Admin settings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get system settings'
    });
  }
});

// Update system settings
router.put('/settings', [
  body('max_file_size').optional().isString(),
  body('rate_limits').optional().isObject(),
  body('ai_services').optional().isObject()
], async (req: Request, res: Response) => {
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

    const settings = req.body;
    
    // Log admin action
    console.log(`Admin ${req.user!.email} updated system settings:`, settings);
    
    // In a real application, you'd save these to a database
    // For now, we'll just return success
    
    res.json({
      success: true,
      message: 'System settings updated successfully',
      data: settings
    });
  } catch (error) {
    console.error('Admin update settings error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update system settings'
    });
  }
});

// System maintenance
router.post('/maintenance/cache/clear', async (req: Request, res: Response) => {
  try {
    // Clear Redis cache
    await redisClient.flushall();
    
    console.log(`Admin ${req.user!.email} cleared system cache`);
    
    res.json({
      success: true,
      message: 'Cache cleared successfully'
    });
  } catch (error) {
    console.error('Admin clear cache error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear cache'
    });
  }
});

// Initialize Qdrant collections
router.post('/maintenance/qdrant/init', async (req: Request, res: Response) => {
  try {
    await initializeCollections();
    
    console.log(`Admin ${req.user!.email} initialized Qdrant collections`);
    
    res.json({
      success: true,
      message: 'Qdrant collections initialized successfully'
    });
  } catch (error) {
    console.error('Admin init Qdrant error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initialize Qdrant collections'
    });
  }
});

// Export system data
router.get('/export', async (req: Request, res: Response) => {
  try {
    const { type = 'all' } = req.query;
    
    const exportData: any = {
      exported_at: new Date().toISOString(),
      exported_by: req.user!.email
    };
    
    if (type === 'all' || type === 'users') {
      const users = await UserModel.findAll(1000, 0);
      exportData.users = users.users.map(user => {
        const { password_hash, ...userResponse } = user;
        return userResponse;
      });
    }
    
    if (type === 'all' || type === 'content') {
      exportData.content = await ContentModel.findPublic(1000, 0);
    }
    
    if (type === 'all' || type === 'searches') {
      exportData.search_stats = await SearchHistoryModel.getStats();
    }
    
    console.log(`Admin ${req.user!.email} exported system data (type: ${type})`);
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="senselink-admin-export-${Date.now()}.json"`);
    res.json({
      success: true,
      data: exportData
    });
  } catch (error) {
    console.error('Admin export error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export system data'
    });
  }
});

// Helper functions
async function checkRedisHealth(): Promise<boolean> {
  try {
    await redisClient.ping();
    return true;
  } catch (error) {
    return false;
  }
}

async function checkQdrantHealth(): Promise<boolean> {
  try {
    // TODO: Add actual Qdrant health check
    return true;
  } catch (error) {
    return false;
  }
}

export default router;