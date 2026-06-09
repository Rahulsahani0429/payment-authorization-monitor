'use strict';

const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const PAYMENT_STATUS = {
  AUTHORIZED: 'AUTHORIZED',
  CAPTURED: 'CAPTURED',
  VOIDED: 'VOIDED',
  ABANDONED: 'ABANDONED',
};

const REVIEW_STATUS = {
  PENDING: 'PENDING',
  UNDER_REVIEW: 'UNDER_REVIEW',
  RESOLVED: 'RESOLVED',
};

const RISK_LEVEL = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
};

const paymentSchema = new mongoose.Schema(
  {
    paymentId: {
      type: String,
      required: [true, 'paymentId is required'],
      unique: true,
      trim: true,
      default: () => `pay_${uuidv4().replace(/-/g, '').substring(0, 16)}`,
      index: true,
    },
    customerId: {
      type: String,
      required: [true, 'customerId is required'],
      trim: true,
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'amount is required'],
      min: [0.01, 'amount must be greater than 0'],
    },
    currency: {
      type: String,
      required: [true, 'currency is required'],
      uppercase: true,
      trim: true,
      minlength: [3, 'currency must be a 3-letter ISO code'],
      maxlength: [3, 'currency must be a 3-letter ISO code'],
    },
    country: {
      type: String,
      required: [true, 'country is required'],
      uppercase: true,
      trim: true,
      minlength: [2, 'country must be a 2 or 3 letter code'],
      maxlength: [3, 'country must be a 2 or 3 letter code'],
    },
    status: {
      type: String,
      enum: {
        values: Object.values(PAYMENT_STATUS),
        message: `status must be one of: ${Object.values(PAYMENT_STATUS).join(', ')}`,
      },
      default: PAYMENT_STATUS.AUTHORIZED,
      index: true,
    },
    authorizedAt: {
      type: Date,
      required: [true, 'authorizedAt is required'],
      index: true,
    },
    capturedAt: {
      type: Date,
      default: null,
    },
    voidedAt: {
      type: Date,
      default: null,
    },
    reviewStatus: {
      type: String,
      enum: {
        values: Object.values(REVIEW_STATUS),
        message: `reviewStatus must be one of: ${Object.values(REVIEW_STATUS).join(', ')}`,
      },
      default: REVIEW_STATUS.PENDING,
      index: true,
    },
    reviewNotes: {
      type: String,
      default: null,
    },
    riskScore: {
      type: Number,
      default: 0,
      min: 0,
    },
    riskLevel: {
      type: String,
      enum: Object.values(RISK_LEVEL),
      default: RISK_LEVEL.LOW,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

// Compound indexes for frequent query patterns
paymentSchema.index({ status: 1, authorizedAt: 1 });
paymentSchema.index({ customerId: 1, status: 1 });
paymentSchema.index({ currency: 1, status: 1 });
paymentSchema.index({ country: 1, status: 1 });
paymentSchema.index({ riskLevel: 1, reviewStatus: 1 });

const Payment = mongoose.model('Payment', paymentSchema);

module.exports = { Payment, PAYMENT_STATUS, REVIEW_STATUS, RISK_LEVEL };
