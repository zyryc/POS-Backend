const app = require('./app');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const server = app.listen(PORT, HOST, () => {
  logger.info(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║        🚀 POS System API Server Started                   ║
║                                                            ║
║        Environment: ${process.env.NODE_ENV?.toUpperCase() || 'DEVELOPMENT'}                              ║
║        Server:      http://${HOST}:${PORT}                     ║
║        API:         http://${HOST}:${PORT}/api/v1              ║
║        Health:      http://${HOST}:${PORT}/health              ║
║                                                            ║
║        Time:        ${new Date().toISOString()}           ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
  
  logger.info('✓ Server is ready to accept connections');
});

// Handle server errors
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    logger.error(`✗ Port ${PORT} is already in use`);
  } else {
    logger.error('✗ Server error:', error);
  }
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't crash the server, but log the error
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  // Gracefully shutdown
  process.exit(1);
});

module.exports = server;

