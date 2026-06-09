'use strict';

const paymentService = require('../services/payment.service');
const reviewService = require('../services/review.service');
const { sendSuccess } = require('../utils/response');

/**
 * GET /api/payments
 * List all payments with optional filters and pagination.
 */
const getAllPayments = async (req, res, next) => {
  try {
    const { data, meta } = await paymentService.getAllPayments(req.query);
    return sendSuccess(res, 200, 'Payments retrieved successfully', data, meta);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/payments/abandoned
 * List payments that qualify as abandoned holds.
 */
const getAbandonedPayments = async (req, res, next) => {
  try {
    const { data, meta } = await paymentService.getAbandonedPayments(req.query);
    return sendSuccess(res, 200, 'Abandoned payments retrieved successfully', data, meta);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/payments/:id
 * Get a single payment by ID.
 */
const getPaymentById = async (req, res, next) => {
  try {
    const payment = await paymentService.getPaymentById(req.params.id);
    return sendSuccess(res, 200, 'Payment retrieved successfully', payment);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/payments/:id/risk
 * Get the risk score and breakdown for a payment.
 */
const getPaymentRisk = async (req, res, next) => {
  try {
    const risk = await paymentService.getPaymentRisk(req.params.id);
    return sendSuccess(res, 200, 'Risk score calculated successfully', risk);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/payments
 * Create a new payment.
 */
const createPayment = async (req, res, next) => {
  try {
    const payment = await paymentService.createPayment(req.body);
    return sendSuccess(res, 201, 'Payment created successfully', payment);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/payments/:id
 * Update a payment by ID.
 */
const updatePayment = async (req, res, next) => {
  try {
    const payment = await paymentService.updatePayment(req.params.id, req.body);
    return sendSuccess(res, 200, 'Payment updated successfully', payment);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/payments/:id
 * Delete a payment by ID.
 */
const deletePayment = async (req, res, next) => {
  try {
    await paymentService.deletePayment(req.params.id);
    return sendSuccess(res, 200, 'Payment deleted successfully', null);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/payments/:id/review
 * Update the review workflow status of a payment.
 */
const reviewPayment = async (req, res, next) => {
  try {
    const { reviewStatus, notes } = req.body;
    const payment = await reviewService.updateReview(req.params.id, reviewStatus, notes);
    return sendSuccess(res, 200, 'Review status updated successfully', payment);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/payments/mark-abandoned
 * Batch mark all qualifying payments as ABANDONED.
 */
const markAbandonedPayments = async (req, res, next) => {
  try {
    const result = await paymentService.markAbandonedPayments();
    return sendSuccess(res, 200, `Marked ${result.marked} payments as ABANDONED`, result);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllPayments,
  getAbandonedPayments,
  getPaymentById,
  getPaymentRisk,
  createPayment,
  updatePayment,
  deletePayment,
  reviewPayment,
  markAbandonedPayments,
};
