import { body, query, ValidationChain } from 'express-validator';

// User validation rules
export const userValidation = {
  register: [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
    body('full_name')
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters')
  ],
  
  login: [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),
    body('password')
      .notEmpty()
      .withMessage('Password is required')
  ],
  
  updateProfile: [
    body('full_name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters'),
    body('preferences')
      .optional()
      .isObject()
      .withMessage('Preferences must be an object')
  ],
  
  changePassword: [
    body('current_password')
      .notEmpty()
      .withMessage('Current password is required'),
    body('new_password')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
  ]
};

// Content validation rules
export const contentValidation = {
  upload: [
    body('title')
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('Title must be between 1 and 200 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
    body('tags')
      .optional()
      .isArray()
      .withMessage('Tags must be an array')
      .custom((tags) => {
        if (tags && tags.length > 10) {
          throw new Error('Maximum 10 tags allowed');
        }
        if (tags && tags.some((tag: string) => typeof tag !== 'string' || tag.length > 50)) {
          throw new Error('Each tag must be a string with maximum 50 characters');
        }
        return true;
      }),
    body('is_public')
      .optional()
      .isBoolean()
      .withMessage('is_public must be a boolean'),
    body('sensory_attributes')
      .optional()
      .isObject()
      .withMessage('Sensory attributes must be an object')
      .custom((attributes) => {
        if (attributes) {
          const { visual, auditory, tactile } = attributes;
          if (visual && typeof visual !== 'object') {
            throw new Error('Visual attributes must be an object');
          }
          if (auditory && typeof auditory !== 'object') {
            throw new Error('Auditory attributes must be an object');
          }
          if (tactile && typeof tactile !== 'object') {
            throw new Error('Tactile attributes must be an object');
          }
        }
        return true;
      })
  ],
  
  update: [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 1, max: 200 })
      .withMessage('Title must be between 1 and 200 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
    body('tags')
      .optional()
      .isArray()
      .withMessage('Tags must be an array')
      .custom((tags) => {
        if (tags && tags.length > 10) {
          throw new Error('Maximum 10 tags allowed');
        }
        if (tags && tags.some((tag: string) => typeof tag !== 'string' || tag.length > 50)) {
          throw new Error('Each tag must be a string with maximum 50 characters');
        }
        return true;
      }),
    body('is_public')
      .optional()
      .isBoolean()
      .withMessage('is_public must be a boolean'),
    body('sensory_attributes')
      .optional()
      .isObject()
      .withMessage('Sensory attributes must be an object')
  ]
};

// Search validation rules
export const searchValidation = {
  search: [
    query('q')
      .optional()
      .trim()
      .isLength({ min: 1, max: 500 })
      .withMessage('Search query must be between 1 and 500 characters'),
    query('type')
      .optional()
      .isIn(['text', 'image', 'audio', 'multimodal'])
      .withMessage('Search type must be one of: text, image, audio, multimodal'),
    query('tags')
      .optional()
      .custom((value) => {
        if (typeof value === 'string') {
          try {
            const tags = JSON.parse(value);
            if (!Array.isArray(tags)) {
              throw new Error('Tags must be an array');
            }
            if (tags.length > 10) {
              throw new Error('Maximum 10 tags allowed');
            }
            return true;
          } catch {
            throw new Error('Tags must be a valid JSON array');
          }
        }
        return true;
      }),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('offset')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Offset must be a non-negative integer'),
    query('visual')
      .optional()
      .custom((value) => {
        if (typeof value === 'string') {
          try {
            JSON.parse(value);
            return true;
          } catch {
            throw new Error('Visual filters must be valid JSON');
          }
        }
        return true;
      }),
    query('auditory')
      .optional()
      .custom((value) => {
        if (typeof value === 'string') {
          try {
            JSON.parse(value);
            return true;
          } catch {
            throw new Error('Auditory filters must be valid JSON');
          }
        }
        return true;
      }),
    query('tactile')
      .optional()
      .custom((value) => {
        if (typeof value === 'string') {
          try {
            JSON.parse(value);
            return true;
          } catch {
            throw new Error('Tactile filters must be valid JSON');
          }
        }
        return true;
      })
  ]
};

// Admin validation rules
export const adminValidation = {
  updateUserStatus: [
    body('is_active')
      .isBoolean()
      .withMessage('is_active must be a boolean'),
    body('reason')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Reason must not exceed 500 characters')
  ],
  
  updateUserRole: [
    body('role')
      .isIn(['user', 'admin'])
      .withMessage('Role must be either user or admin'),
    body('reason')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Reason must not exceed 500 characters')
  ],
  
  deleteContent: [
    body('reason')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Reason must not exceed 500 characters')
  ]
};

// Common validation helpers
export const commonValidation = {
  pagination: [
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('offset')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Offset must be a non-negative integer')
  ],
  
  uuid: (field: string): ValidationChain => {
    return body(field)
      .isUUID()
      .withMessage(`${field} must be a valid UUID`);
  },
  
  uuidParam: (param: string): ValidationChain => {
    return query(param)
      .isUUID()
      .withMessage(`${param} must be a valid UUID`);
  }
};

// File validation helpers
export const fileValidation = {
  isValidImageType: (mimetype: string): boolean => {
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    return validTypes.includes(mimetype);
  },
  
  isValidAudioType: (mimetype: string): boolean => {
    const validTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/webm'];
    return validTypes.includes(mimetype);
  },
  
  isValidVideoType: (mimetype: string): boolean => {
    const validTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/mov'];
    return validTypes.includes(mimetype);
  },
  
  isValidTextType: (mimetype: string): boolean => {
    const validTypes = ['text/plain', 'text/markdown', 'application/pdf'];
    return validTypes.includes(mimetype);
  },
  
  getFileCategory: (mimetype: string): string | null => {
    if (fileValidation.isValidImageType(mimetype)) return 'image';
    if (fileValidation.isValidAudioType(mimetype)) return 'audio';
    if (fileValidation.isValidVideoType(mimetype)) return 'video';
    if (fileValidation.isValidTextType(mimetype)) return 'text';
    return null;
  },
  
  validateFileSize: (size: number, maxSize: number = 100 * 1024 * 1024): boolean => {
    return size <= maxSize;
  }
};

// Sensory attributes validation
export const sensoryValidation = {
  validateVisualAttributes: (visual: any): boolean => {
    if (!visual || typeof visual !== 'object') return true;
    
    const validKeys = ['brightness', 'contrast', 'color_palette', 'composition', 'style'];
    const keys = Object.keys(visual);
    
    return keys.every(key => validKeys.includes(key));
  },
  
  validateAuditoryAttributes: (auditory: any): boolean => {
    if (!auditory || typeof auditory !== 'object') return true;
    
    const validKeys = ['volume', 'pitch', 'tempo', 'genre', 'mood', 'instruments'];
    const keys = Object.keys(auditory);
    
    return keys.every(key => validKeys.includes(key));
  },
  
  validateTactileAttributes: (tactile: any): boolean => {
    if (!tactile || typeof tactile !== 'object') return true;
    
    const validKeys = ['texture', 'temperature', 'pressure', 'material', 'surface'];
    const keys = Object.keys(tactile);
    
    return keys.every(key => validKeys.includes(key));
  }
};

export default {
  userValidation,
  contentValidation,
  searchValidation,
  adminValidation,
  commonValidation,
  fileValidation,
  sensoryValidation
};