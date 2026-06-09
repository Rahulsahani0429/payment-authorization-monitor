'use strict';

const mongoose = require('mongoose');
const { sendSuccess } = require('../utils/response');

/**
 * GET /health
 * Returns application and database health status.
 */
const getHealth = async (_req, res) => {
  const dbState = mongoose.connection.readyState;

  // Mongoose readyState: 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const isHealthy = dbState === 1;

  const health = {
    status: isHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    database: {
      status: dbStateMap[dbState] || 'unknown',
      host: mongoose.connection.host || 'N/A',
      name: mongoose.connection.name || 'N/A',
    },
    version: require('../../package.json').version,
  };

  return sendSuccess(
    res,
    isHealthy ? 200 : 503,
    isHealthy ? 'Service is healthy' : 'Service is degraded',
    health
  );
};

module.exports = { getHealth };
