'use strict';

require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./config/database');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  // Connect to MongoDB first
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════╗
║         💳 Payment Hold Monitor API              ║
╠══════════════════════════════════════════════════╣
║  🚀 Server : http://localhost:${PORT}               ║
║  📚 Docs   : http://localhost:${PORT}/api-docs       ║
║  🏥 Health : http://localhost:${PORT}/health         ║
║  🌍 Env    : ${(process.env.NODE_ENV || 'development').padEnd(35)}║
╚══════════════════════════════════════════════════╝
    `);
  });

  // Graceful shutdown
  const gracefulShutdown = async (signal) => {
    console.log(`\n⚡ ${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      const { disconnectDB } = require('./config/database');
      await disconnectDB();
      console.log('✅ Server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
  });

  // Handle uncaught exceptions
  process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
    process.exit(1);
  });
};

startServer();
