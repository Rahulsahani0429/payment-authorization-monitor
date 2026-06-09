'use strict';

const express = require('express');
const router = express.Router();

const { getHealth } = require('../controllers/health.controller');
const paymentRoutes = require('./payment.routes');
const analyticsRoutes = require('./analytics.routes');
const importRoutes = require('./import.routes');

/**
 * @swagger
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: Application health check
 *     description: Returns service health status including database connectivity and uptime.
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   type: object
 *                   properties:
 *                     status: { type: string, example: healthy }
 *                     timestamp: { type: string, format: date-time }
 *                     uptime: { type: number, example: 3600 }
 *                     environment: { type: string, example: production }
 *                     database:
 *                       type: object
 *                       properties:
 *                         status: { type: string, example: connected }
 *                         host: { type: string }
 *                         name: { type: string }
 *                     version: { type: string, example: 1.0.0 }
 *       503:
 *         description: Service is degraded (database disconnected)
 */
router.get('/health', getHealth);

// API Routes
router.use('/api/payments', paymentRoutes);
router.use('/api', analyticsRoutes);
router.use('/api', importRoutes);

module.exports = router;
