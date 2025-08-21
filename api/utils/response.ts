import { Response } from 'express';

// Standard API response interface
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  details?: any;
  pagination?: {
    limit: number;
    offset: number;
    total?: number;
    has_more?: boolean;
  };
  meta?: {
    timestamp: string;
    request_id?: string;
    version?: string;
  };
}

// Success response helper
export const successResponse = <T>(
  res: Response,
  data?: T,
  message?: string,
  statusCode: number = 200,
  pagination?: ApiResponse['pagination']
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message,
    pagination,
    meta: {
      timestamp: new Date().toISOString()
    }
  };

  return res.status(statusCode).json(response);
};

// Error response helper
export const errorResponse = (
  res: Response,
  error: string,
  statusCode: number = 500,
  details?: any
): Response => {
  const response: ApiResponse = {
    success: false,
    error,
    details,
    meta: {
      timestamp: new Date().toISOString()
    }
  };

  return res.status(statusCode).json(response);
};

// Validation error response
export const validationErrorResponse = (
  res: Response,
  errors: any[],
  message: string = 'Validation failed'
): Response => {
  return errorResponse(res, message, 400, errors);
};

// Not found response
export const notFoundResponse = (
  res: Response,
  resource: string = 'Resource'
): Response => {
  return errorResponse(res, `${resource} not found`, 404);
};

// Unauthorized response
export const unauthorizedResponse = (
  res: Response,
  message: string = 'Unauthorized access'
): Response => {
  return errorResponse(res, message, 401);
};

// Forbidden response
export const forbiddenResponse = (
  res: Response,
  message: string = 'Access forbidden'
): Response => {
  return errorResponse(res, message, 403);
};

// Conflict response
export const conflictResponse = (
  res: Response,
  message: string = 'Resource conflict'
): Response => {
  return errorResponse(res, message, 409);
};

// Too many requests response
export const tooManyRequestsResponse = (
  res: Response,
  message: string = 'Too many requests'
): Response => {
  return errorResponse(res, message, 429);
};

// Internal server error response
export const internalServerErrorResponse = (
  res: Response,
  message: string = 'Internal server error'
): Response => {
  return errorResponse(res, message, 500);
};

// Service unavailable response
export const serviceUnavailableResponse = (
  res: Response,
  message: string = 'Service temporarily unavailable'
): Response => {
  return errorResponse(res, message, 503);
};

// Paginated response helper
export const paginatedResponse = <T>(
  res: Response,
  data: T[],
  limit: number,
  offset: number,
  total?: number,
  message?: string
): Response => {
  const pagination = {
    limit,
    offset,
    total,
    has_more: total ? (offset + limit) < total : data.length === limit
  };

  return successResponse(res, data, message, 200, pagination);
};

// Created response helper
export const createdResponse = <T>(
  res: Response,
  data: T,
  message: string = 'Resource created successfully'
): Response => {
  return successResponse(res, data, message, 201);
};

// Updated response helper
export const updatedResponse = <T>(
  res: Response,
  data: T,
  message: string = 'Resource updated successfully'
): Response => {
  return successResponse(res, data, message, 200);
};

// Deleted response helper
export const deletedResponse = (
  res: Response,
  message: string = 'Resource deleted successfully'
): Response => {
  return successResponse(res, null, message, 200);
};

// No content response helper
export const noContentResponse = (res: Response): Response => {
  return res.status(204).send();
};

// File response helper
export const fileResponse = (
  res: Response,
  buffer: Buffer,
  filename: string,
  mimetype: string
): Response => {
  res.setHeader('Content-Type', mimetype);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  return res.send(buffer);
};

// Stream response helper
export const streamResponse = (
  res: Response,
  stream: NodeJS.ReadableStream,
  mimetype: string,
  filename?: string
): void => {
  res.setHeader('Content-Type', mimetype);
  if (filename) {
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  }
  stream.pipe(res);
};

// Health check response
export const healthCheckResponse = (
  res: Response,
  services: Record<string, boolean>,
  version?: string
): Response => {
  const allHealthy = Object.values(services).every(status => status);
  const statusCode = allHealthy ? 200 : 503;
  
  const response = {
    success: allHealthy,
    status: allHealthy ? 'healthy' : 'unhealthy',
    services,
    version,
    timestamp: new Date().toISOString()
  };

  return res.status(statusCode).json(response);
};

// Error class for API errors
export class ApiError extends Error {
  public statusCode: number;
  public details?: any;

  constructor(message: string, statusCode: number = 500, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

// Common error types
export class ValidationError extends ApiError {
  constructor(message: string = 'Validation failed', details?: any) {
    super(message, 400, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends ApiError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message: string = 'Unauthorized access') {
    super(message, 401);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends ApiError {
  constructor(message: string = 'Access forbidden') {
    super(message, 403);
    this.name = 'ForbiddenError';
  }
}

export class ConflictError extends ApiError {
  constructor(message: string = 'Resource conflict') {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends ApiError {
  constructor(message: string = 'Too many requests') {
    super(message, 429);
    this.name = 'RateLimitError';
  }
}

export class ServiceUnavailableError extends ApiError {
  constructor(message: string = 'Service temporarily unavailable') {
    super(message, 503);
    this.name = 'ServiceUnavailableError';
  }
}

// Error handler middleware helper
export const handleApiError = (error: any, res: Response): Response => {
  if (error instanceof ApiError) {
    return errorResponse(res, error.message, error.statusCode, error.details);
  }

  // Handle specific error types
  if (error.name === 'ValidationError') {
    return validationErrorResponse(res, error.details || [], error.message);
  }

  if (error.name === 'CastError' || error.name === 'TypeError') {
    return errorResponse(res, 'Invalid data format', 400);
  }

  if (error.code === 'ENOENT') {
    return notFoundResponse(res, 'File');
  }

  if (error.code === 'EACCES') {
    return forbiddenResponse(res, 'File access denied');
  }

  // Log unexpected errors
  console.error('Unexpected error:', error);
  return internalServerErrorResponse(res, 'An unexpected error occurred');
};

export default {
  successResponse,
  errorResponse,
  validationErrorResponse,
  notFoundResponse,
  unauthorizedResponse,
  forbiddenResponse,
  conflictResponse,
  tooManyRequestsResponse,
  internalServerErrorResponse,
  serviceUnavailableResponse,
  paginatedResponse,
  createdResponse,
  updatedResponse,
  deletedResponse,
  noContentResponse,
  fileResponse,
  streamResponse,
  healthCheckResponse,
  handleApiError,
  ApiError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  RateLimitError,
  ServiceUnavailableError
};