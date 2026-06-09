'use strict';

const express = require('express');
const router = express.Router();

const paymentController = require('../controllers/payment.controller');
const validate = require('../middleware/validate');
const {
  queryPaymentsRules,
  createPaymentRules,
  updatePaymentRules,
  reviewPaymentRules,
} = require('../validations/payment.validation');

/**
 * @swagger
 * /api/payments:
 *   get:
 *     tags: [Payments]
 *     summary: List all payments
 *     description: Retrieve a paginated list of payments with optional filtering and sorting.
 *     parameters:
 *       - $ref: '#/components/parameters/pageParam'
 *       - $ref: '#/components/parameters/limitParam'
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [AUTHORIZED, CAPTURED, VOIDED, ABANDONED]
 *         description: Filter by payment status
 *       - in: query
 *         name: currency
 *         schema: { type: string }
 *         description: Filter by currency (e.g., USD)
 *       - in: query
 *         name: country
 *         schema: { type: string }
 *         description: Filter by country (e.g., US)
 *       - in: query
 *         name: customerId
 *         schema: { type: string }
 *         description: Filter by customer ID
 *       - in: query
 *         name: reviewStatus
 *         schema:
 *           type: string
 *           enum: [PENDING, UNDER_REVIEW, RESOLVED]
 *         description: Filter by review status
 *       - in: query
 *         name: minAmount
 *         schema: { type: number }
 *         description: Minimum amount filter
 *       - in: query
 *         name: maxAmount
 *         schema: { type: number }
 *         description: Maximum amount filter
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [amount, authorizedAt, createdAt, riskScore]
 *         description: Field to sort by
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         description: Sort order
 *     responses:
 *       200:
 *         description: List of payments with pagination
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginatedPayments'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 */
router.get('/', queryPaymentsRules, validate, paymentController.getAllPayments);

/**
 * @swagger
 * /api/payments/abandoned:
 *   get:
 *     tags: [Payments]
 *     summary: Get abandoned payment holds
 *     description: >
 *       Returns payments with status=AUTHORIZED, capturedAt=null, voidedAt=null,
 *       and authorizedAt older than ABANDON_THRESHOLD_HOURS (default 72h).
 *     parameters:
 *       - $ref: '#/components/parameters/pageParam'
 *       - $ref: '#/components/parameters/limitParam'
 *     responses:
 *       200:
 *         description: List of abandoned payments
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PaginatedPayments'
 */
router.get('/abandoned', paymentController.getAbandonedPayments);

/**
 * @swagger
 * /api/payments/mark-abandoned:
 *   post:
 *     tags: [Payments]
 *     summary: Batch mark abandoned payments
 *     description: Finds all qualifying abandoned holds and sets their status to ABANDONED.
 *     responses:
 *       200:
 *         description: Number of payments marked as ABANDONED
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 message: { type: string }
 *                 data:
 *                   type: object
 *                   properties:
 *                     marked: { type: number }
 */
router.post('/mark-abandoned', paymentController.markAbandonedPayments);

/**
 * @swagger
 * /api/payments/{id}:
 *   get:
 *     tags: [Payments]
 *     summary: Get a payment by ID
 *     description: Retrieve a single payment using its MongoDB _id or paymentId.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: MongoDB _id or paymentId
 *     responses:
 *       200:
 *         description: Payment document
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   $ref: '#/components/schemas/Payment'
 *       404:
 *         description: Payment not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 */
router.get('/:id', paymentController.getPaymentById);

/**
 * @swagger
 * /api/payments/{id}/risk:
 *   get:
 *     tags: [Payments]
 *     summary: Get risk score for a payment
 *     description: Calculates and returns the risk score and breakdown for a specific payment.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: MongoDB _id or paymentId
 *     responses:
 *       200:
 *         description: Risk score result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   $ref: '#/components/schemas/RiskResult'
 *       404:
 *         description: Payment not found
 */
router.get('/:id/risk', paymentController.getPaymentRisk);

/**
 * @swagger
 * /api/payments:
 *   post:
 *     tags: [Payments]
 *     summary: Create a new payment
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreatePaymentRequest'
 *     responses:
 *       201:
 *         description: Payment created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 data:
 *                   $ref: '#/components/schemas/Payment'
 *       400:
 *         description: Validation error
 *       409:
 *         description: Duplicate paymentId
 */
router.post('/', createPaymentRules, validate, paymentController.createPayment);

/**
 * @swagger
 * /api/payments/{id}:
 *   put:
 *     tags: [Payments]
 *     summary: Update a payment
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdatePaymentRequest'
 *     responses:
 *       200:
 *         description: Payment updated successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: Payment not found
 */
router.put('/:id', updatePaymentRules, validate, paymentController.updatePayment);

/**
 * @swagger
 * /api/payments/{id}:
 *   delete:
 *     tags: [Payments]
 *     summary: Delete a payment
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Payment deleted successfully
 *       404:
 *         description: Payment not found
 */
router.delete('/:id', paymentController.deletePayment);

/**
 * @swagger
 * /api/payments/{id}/review:
 *   post:
 *     tags: [Payments]
 *     summary: Update payment review status
 *     description: >
 *       Enforces state machine transitions:
 *       PENDING → UNDER_REVIEW → RESOLVED.
 *       UNDER_REVIEW can revert to PENDING. RESOLVED is terminal.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ReviewRequest'
 *     responses:
 *       200:
 *         description: Review status updated
 *       400:
 *         description: Invalid status transition or validation error
 *       404:
 *         description: Payment not found
 */
router.post('/:id/review', reviewPaymentRules, validate, paymentController.reviewPayment);

module.exports = router;
