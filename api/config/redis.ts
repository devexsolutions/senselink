import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    reconnectStrategy: (retries) => Math.min(retries * 50, 500)
  }
});

redisClient.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

redisClient.on('connect', () => {
  console.log('Connected to Redis');
});

redisClient.on('ready', () => {
  console.log('Redis client ready');
});

redisClient.on('end', () => {
  console.log('Redis connection ended');
});

// Connect to Redis
const connectRedis = async () => {
  try {
    await redisClient.connect();
  } catch (error) {
    console.error('Failed to connect to Redis:', error);
  }
};

// Cache helper functions
export const cacheService = {
  get: async (key: string) => {
    try {
      return await redisClient.get(key);
    } catch (error) {
      console.error('Redis GET error:', error);
      return null;
    }
  },

  set: async (key: string, value: string, expireInSeconds?: number) => {
    try {
      if (expireInSeconds) {
        return await redisClient.setEx(key, expireInSeconds, value);
      }
      return await redisClient.set(key, value);
    } catch (error) {
      console.error('Redis SET error:', error);
      return null;
    }
  },

  del: async (key: string) => {
    try {
      return await redisClient.del(key);
    } catch (error) {
      console.error('Redis DEL error:', error);
      return null;
    }
  },

  exists: async (key: string) => {
    try {
      return await redisClient.exists(key);
    } catch (error) {
      console.error('Redis EXISTS error:', error);
      return false;
    }
  }
};

export { redisClient, connectRedis };
export default redisClient;