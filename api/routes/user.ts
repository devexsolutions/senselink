import { Router, Request, Response } from 'express';
import { UserModel } from '../models/User.js';
import { ContentModel } from '../models/Content.js';
import { SearchHistoryModel } from '../models/SearchHistory.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { body, query, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';

const router = Router();

// Get user statistics
router.get('/stats', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    
    // Get user's content count by type
    const contentStats = await ContentModel.findByUser(userId, 1000, 0);
    const contentByType = contentStats.content.reduce((acc: any, content) => {
      acc[content.file_type] = (acc[content.file_type] || 0) + 1;
      return acc;
    }, {});
    
    // Get user's search history count
    const searchHistory = await SearchHistoryModel.findByUser(userId, 1000, 0);
    const searchCount = searchHistory.searches.length;
    
    // Get recent searches
    const recentSearches = await SearchHistoryModel.findByUser(userId, 5, 0);
    
    const stats = {
      content: {
        total: contentStats.content.length,
        by_type: contentByType,
        public_count: contentStats.content.filter(c => c.is_public).length,
        private_count: contentStats.content.filter(c => !c.is_public).length
      },
      searches: {
        total: searchCount,
        recent: recentSearches
      },
      account: {
        subscription_plan: req.user!.subscription_plan,
        role: req.user!.role,
        member_since: new Date()
      }
    };
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user statistics'
    });
  }
});

// Change password
router.put('/password', authenticateToken, [
  body('current_password').notEmpty(),
  body('new_password').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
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

    const { current_password, new_password } = req.body;
    
    // Get current user
    const user = await UserModel.findById(req.user!.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Verify current password
    const isValidPassword = await UserModel.verifyPassword(current_password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Current password is incorrect'
      });
    }

    // Hash new password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(new_password, saltRounds);

    // Update password
    await UserModel.update(req.user!.id, { password_hash: hashedPassword });

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to change password'
    });
  }
});

// Update subscription plan
router.put('/subscription', authenticateToken, [
  body('plan').isIn(['free', 'basic', 'premium', 'enterprise'])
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

    const { plan } = req.body;
    
    // Update subscription plan
    const updatedUser = await UserModel.update(req.user!.id, { subscription_plan: plan });
    
    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Remove password from response
    const { password_hash, ...userResponse } = updatedUser;

    res.json({
      success: true,
      message: 'Subscription plan updated successfully',
      data: { user: userResponse }
    });
  } catch (error) {
    console.error('Update subscription error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update subscription plan'
    });
  }
});

// Delete user account
router.delete('/account', authenticateToken, [
  body('password').notEmpty(),
  body('confirmation').equals('DELETE_MY_ACCOUNT')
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

    const { password } = req.body;
    
    // Get current user
    const user = await UserModel.findById(req.user!.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Verify password
    const isValidPassword = await UserModel.verifyPassword(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Password is incorrect'
      });
    }

    // Delete user's content
    const userContent = await ContentModel.findByUser(req.user!.id, 1000, 0);
    for (const content of userContent.content) {
      await ContentModel.delete(content.id);
    }

    // Delete user's search history
    await SearchHistoryModel.deleteByUser(req.user!.id);

    // Delete user account
    const deleted = await UserModel.delete(req.user!.id);
    if (!deleted) {
      return res.status(500).json({
        success: false,
        error: 'Failed to delete account'
      });
    }

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete account'
    });
  }
});

// Get user activity feed
router.get('/activity', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    
    // Get recent content uploads
    const recentContent = await ContentModel.findByUser(
      req.user!.id,
      parseInt(limit as string) / 2,
      parseInt(offset as string)
    );
    
    // Get recent searches
    const recentSearches = await SearchHistoryModel.findByUser(
      req.user!.id,
      parseInt(limit as string) / 2,
      parseInt(offset as string)
    );
    
    // Combine and sort by date
    const activities = [
      ...recentContent.content.map(content => ({
        type: 'content_upload',
        id: content.id,
        title: content.title,
        content_type: content.file_type,
        created_at: content.created_at,
        data: content
      })),
      ...recentSearches.searches.map(search => ({
        type: 'search',
        id: search.id,
        title: `Search: ${search.query_text || 'Unknown'}`,
        content_type: search.query_type,
        created_at: search.created_at,
        data: search
      }))
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    
    res.json({
      success: true,
      data: activities.slice(0, parseInt(limit as string))
    });
  } catch (error) {
    console.error('Get user activity error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user activity'
    });
  }
});

// Export user data
router.get('/export', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    
    // Get user data
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Get user's content
    const contentResult = await ContentModel.findByUser(userId, 1000, 0);
    
    // Get user's search history
    const searchHistory = await SearchHistoryModel.findByUser(userId, 1000, 0);
    
    // Remove sensitive data
    const { password_hash, ...userData } = user;
    
    const exportData = {
      user: userData,
      content: contentResult.content.map(c => ({
        ...c,
        // Remove embeddings from export for size reasons
        text_embedding: null,
        image_embedding: null,
        audio_embedding: null,
        multimodal_embedding: null
      })),
      search_history: searchHistory,
      exported_at: new Date().toISOString()
    };
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="senselink-data-${userId}.json"`);
    res.json({
      success: true,
      data: exportData
    });
  } catch (error) {
    console.error('Export user data error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export user data'
    });
  }
});

// Admin routes - require admin role

// Get all users (admin only)
router.get('/admin/list', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { limit = 50, offset = 0, role, subscription_plan } = req.query;
    
    const filters: any = {};
    if (role) filters.role = role;
    if (subscription_plan) filters.subscription_plan = subscription_plan;
    
    const users = await UserModel.findAll(
      Math.floor(parseInt(offset as string) / parseInt(limit as string)) + 1,
      parseInt(limit as string)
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
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get users'
    });
  }
});

// Update user role (admin only)
router.put('/admin/:userId/role', authenticateToken, requireRole(['admin']), [
  body('role').isIn(['basic', 'premium', 'admin'])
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
    const { role } = req.body;
    
    const updatedUser = await UserModel.update(userId, { role });
    
    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Remove password from response
    const { password_hash, ...userResponse } = updatedUser;

    res.json({
      success: true,
      message: 'User role updated successfully',
      data: { user: userResponse }
    });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user role'
    });
  }
});

// Get user statistics (admin only)
router.get('/admin/stats', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const stats = await UserModel.getStats();
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user statistics'
    });
  }
});

export default router;