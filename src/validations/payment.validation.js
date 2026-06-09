'use strict';

const { body, query, param } = require('express-validator');
const { PAYMENT_STATUS, REVIEW_STATUS } = require('../models/payment.model');

// ─── Payment Query Rules ─────────────────────────────────────────────────────

const queryPaymentsRules = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100')
    .toInt(),

  query('status')
    .optional()
    .isIn(Object.values(PAYMENT_STATUS))
    .withMessage(`status must be one of: ${Object.values(PAYMENT_STATUS).join(', ')}`),

  query('currency')
    .optional()
    .isLength({ min: 3, max: 3 })
    .withMessage('currency must be a 3-letter code')
    .toUpperCase(),

  query('country')
    .optional()
    .isLength({ min: 2, max: 3 })
    .withMessage('country must be 2 or 3 letters')
    .toUpperCase(),

  query('customerId')
    .optional()
    .notEmpty()
    .withMessage('customerId cannot be empty'),

  query('reviewStatus')
    .optional()
    .isIn(Object.values(REVIEW_STATUS))
    .withMessage(`reviewStatus must be one of: ${Object.values(REVIEW_STATUS).join(', ')}`),

  query('minAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('minAmount must be a non-negative number')
    .toFloat(),

  query('maxAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('maxAmount must be a non-negative number')
    .toFloat(),

  query('sortBy')
    .optional()
    .isIn(['amount', 'authorizedAt', 'createdAt', 'riskScore'])
    .withMessage('sortBy must be one of: amount, authorizedAt, createdAt, riskScore'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('sortOrder must be asc or desc'),
];

// ─── Create Payment Rules ─────────────────────────────────────────────────────

const createPaymentRules = [
  body('paymentId')
    .optional()
    .notEmpty()
    .withMessage('paymentId cannot be empty')
    .trim(),

  body('customerId')
    .notEmpty()
    .withMessage('customerId is required')
    .trim(),

  body('amount')
    .notEmpty()
    .withMessage('amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('amount must be greater than 0')
    .toFloat(),

  body('currency')
    .notEmpty()
    .withMessage('currency is required')
    .isLength({ min: 3, max: 3 })
    .withMessage('currency must be a 3-letter ISO code (e.g., USD)')
    .toUpperCase(),

  body('country')
    .notEmpty()
    .withMessage('country is required')
    .isLength({ min: 2, max: 3 })
    .withMessage('country must be a 2 or 3 letter code (e.g., US)')
    .toUpperCase(),

  body('status')
    .optional()
    .isIn(Object.values(PAYMENT_STATUS))
    .withMessage(`status must be one of: ${Object.values(PAYMENT_STATUS).join(', ')}`),

  body('authorizedAt')
    .notEmpty()
    .withMessage('authorizedAt is required')
    .isISO8601()
    .withMessage('authorizedAt must be a valid ISO8601 date')
    .toDate(),

  body('capturedAt')
    .optional({ nullable: true })
    .isISO8601()
    .withMessage('capturedAt must be a valid ISO8601 date')
    .toDate(),

  body('voidedAt')
    .optional({ nullable: true })
    .isISO8601()
    .withMessage('voidedAt must be a valid ISO8601 date')
    .toDate(),
];

// ─── Update Payment Rules ─────────────────────────────────────────────────────

const updatePaymentRules = [
  param('id')
    .notEmpty()
    .withMessage('Payment id is required'),

  body('customerId')
    .optional()
    .notEmpty()
    .withMessage('customerId cannot be empty')
    .trim(),

  body('amount')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('amount must be greater than 0')
    .toFloat(),

  body('currency')
    .optional()
    .isLength({ min: 3, max: 3 })
    .withMessage('currency must be a 3-letter ISO code')
    .toUpperCase(),

  body('country')
    .optional()
    .isLength({ min: 2, max: 3 })
    .withMessage('country must be 2 or 3 letters')
    .toUpperCase(),

  body('status')
    .optional()
    .isIn(Object.values(PAYMENT_STATUS))
    .withMessage(`status must be one of: ${Object.values(PAYMENT_STATUS).join(', ')}`),

  body('capturedAt')
    .optional({ nullable: true })
    .isISO8601()
    .withMessage('capturedAt must be a valid ISO8601 date')
    .toDate(),

  body('voidedAt')
    .optional({ nullable: true })
    .isISO8601()
    .withMessage('voidedAt must be a valid ISO8601 date')
    .toDate(),
];

// ─── Review Rules ─────────────────────────────────────────────────────────────

const reviewPaymentRules = [
  param('id')
    .notEmpty()
    .withMessage('Payment id is required'),

  body('reviewStatus')
    .notEmpty()
    .withMessage('reviewStatus is required')
    .isIn(Object.values(REVIEW_STATUS))
    .withMessage(`reviewStatus must be one of: ${Object.values(REVIEW_STATUS).join(', ')}`),

  body('notes')
    .optional()
    .isString()
    .withMessage('notes must be a string')
    .trim(),
];

module.exports = {
  queryPaymentsRules,
  createPaymentRules,
  updatePaymentRules,
  reviewPaymentRules,
};
