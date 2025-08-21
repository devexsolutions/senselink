import { QdrantClient } from '@qdrant/js-client-rest';
import dotenv from 'dotenv';

dotenv.config();

const qdrantClient = new QdrantClient({
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY,
});

// Collection configurations
export const COLLECTIONS = {
  IMAGE_EMBEDDINGS: 'image_embeddings',
  AUDIO_EMBEDDINGS: 'audio_embeddings',
  TEXT_EMBEDDINGS: 'text_embeddings',
  MULTIMODAL_EMBEDDINGS: 'multimodal_embeddings'
};

// Vector dimensions for different models
export const VECTOR_DIMENSIONS = {
  IMAGE: 512,    // CLIP image embeddings
  AUDIO: 768,    // Whisper embeddings
  TEXT: 1536,    // OpenAI text-embedding-ada-002
  MULTIMODAL: 1024 // Combined embeddings
};

// Initialize collections
export const initializeCollections = async () => {
  try {
    console.log('Initializing Qdrant collections...');
    
    // Check if collections exist, create if they don't
    const collections = await qdrantClient.getCollections();
    const existingCollections = collections.collections.map(c => c.name);
    
    // Image embeddings collection
    if (!existingCollections.includes(COLLECTIONS.IMAGE_EMBEDDINGS)) {
      await qdrantClient.createCollection(COLLECTIONS.IMAGE_EMBEDDINGS, {
        vectors: {
          size: VECTOR_DIMENSIONS.IMAGE,
          distance: 'Cosine'
        }
      });
      console.log(`Created collection: ${COLLECTIONS.IMAGE_EMBEDDINGS}`);
    }
    
    // Audio embeddings collection
    if (!existingCollections.includes(COLLECTIONS.AUDIO_EMBEDDINGS)) {
      await qdrantClient.createCollection(COLLECTIONS.AUDIO_EMBEDDINGS, {
        vectors: {
          size: VECTOR_DIMENSIONS.AUDIO,
          distance: 'Cosine'
        }
      });
      console.log(`Created collection: ${COLLECTIONS.AUDIO_EMBEDDINGS}`);
    }
    
    // Text embeddings collection
    if (!existingCollections.includes(COLLECTIONS.TEXT_EMBEDDINGS)) {
      await qdrantClient.createCollection(COLLECTIONS.TEXT_EMBEDDINGS, {
        vectors: {
          size: VECTOR_DIMENSIONS.TEXT,
          distance: 'Cosine'
        }
      });
      console.log(`Created collection: ${COLLECTIONS.TEXT_EMBEDDINGS}`);
    }
    
    // Multimodal embeddings collection
    if (!existingCollections.includes(COLLECTIONS.MULTIMODAL_EMBEDDINGS)) {
      await qdrantClient.createCollection(COLLECTIONS.MULTIMODAL_EMBEDDINGS, {
        vectors: {
          size: VECTOR_DIMENSIONS.MULTIMODAL,
          distance: 'Cosine'
        }
      });
      console.log(`Created collection: ${COLLECTIONS.MULTIMODAL_EMBEDDINGS}`);
    }
    
    console.log('Qdrant collections initialized successfully');
  } catch (error) {
    console.error('Error initializing Qdrant collections:', error);
    throw error;
  }
};

// Vector search helper
export const searchVectors = async (
  collectionName: string,
  vector: number[],
  limit: number = 10,
  filter?: any
) => {
  try {
    const searchResult = await qdrantClient.search(collectionName, {
      vector,
      limit,
      filter,
      with_payload: true,
      with_vector: false
    });
    return searchResult;
  } catch (error) {
    console.error('Error searching vectors:', error);
    throw error;
  }
};

// Insert vector helper
export const insertVector = async (
  collectionName: string,
  id: string,
  vector: number[],
  payload: any
) => {
  try {
    await qdrantClient.upsert(collectionName, {
      wait: true,
      points: [{
        id,
        vector,
        payload
      }]
    });
  } catch (error) {
    console.error('Error inserting vector:', error);
    throw error;
  }
};

export default qdrantClient;