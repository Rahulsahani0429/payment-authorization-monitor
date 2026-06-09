'use strict';

const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analytics.controller');

/**
 * @swagger
 * /api/dashboard:
 *   get:
 *     tags: [Analytics]
 *     summary: Get payment status dashboard counts
 *     description: Returns the total count of payments grouped by status (authorized, captured, voided, abandoned).
 *     responses:
 *       200:
 *         description: Dashboard counts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 data:
 *                   $ref: '#/components/schemas/DashboardResponse'
 */
router.get('/dashboard', analyticsController.getDashboard);

/**
 * @swagger
 * /api/analytics/currency:
 *   get:
 *     tags: [Analytics]
 *     summary: Payments analytics by currency
 *     description: Aggregates payments by currency, returning counts, total amounts, and status breakdown.
 *     responses:
 *       200:
 *         description: Currency analytics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       currency: { type: string, example: USD }
 *                       count: { type: number }
 *                       totalAmount: { type: number }
 *                       avgAmount: { type: number }
 *                       authorizedCount: { type: number }
 *                       capturedCount: { type: number }
 *                       abandonedCount: { type: number }
 */
router.get('/analytics/currency', analyticsController.getByCurrency);

/**
 * @swagger
 * /api/analytics/country:
 *   get:
 *     tags: [Analytics]
 *     summary: Payments analytics by country
 *     description: Aggregates payments by country, returning counts, total amounts, and status breakdown.
 *     responses:
 *       200:
 *         description: Country analytics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       country: { type: string, example: US }
 *                       count: { type: number }
 *                       totalAmount: { type: number }
 *                       avgAmount: { type: number }
 *                       authorizedCount: { type: number }
 *                       abandonedCount: { type: number }
 */
router.get('/analytics/country', analyticsController.getByCountry);

/**
 * @swagger
 * /api/analytics/risk-summary:
 *   get:
 *     tags: [Analytics]
 *     summary: Risk level distribution summary
 *     description: Returns payment counts and amounts grouped by risk level (LOW, MEDIUM, HIGH).
 *     responses:
 *       200:
 *         description: Risk summary
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       riskLevel: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *                       count: { type: number }
 *                       totalAmount: { type: number }
 *                       avgScore: { type: number }
 *                       avgAmount: { type: number }
 */
router.get('/analytics/risk-summary', analyticsController.getRiskSummary);

module.exports = router;
