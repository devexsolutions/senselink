/**
 * local server entry file, for local development
 */
import app from './app.js';
import { initializeCollections } from './config/qdrant.js';

/**
 * start server with port
 */
const PORT = process.env.PORT || 3001;

// Initialize Qdrant collections on startup
const startServer = async () => {
  try {
    console.log('Initializing Qdrant collections...');
    await initializeCollections();
    console.log('Qdrant collections initialized successfully');
  } catch (error) {
    console.warn('Warning: Could not initialize Qdrant collections:', error);
    console.log('Server will continue without Qdrant. You can initialize collections later via admin panel.');
  }

  const server = app.listen(PORT, () => {
    console.log(`Server ready on port ${PORT}`);
  });

  return server;
};

const server = await startServer();

/**
 * close server
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;