'use strict';

const paymentRepository = require('../repositories/payment.repository');
const { calculateRisk } = require('./risk.service');
const ApiError = require('../utils/ApiError');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { PAYMENT_STATUS } = require('../models/payment.model');

/**
 * Get the abandonment threshold date based on env config.
 * @returns {Date}
 */
const getThresholdDate = () => {
  const hours = parseInt(process.env.ABANDON_THRESHOLD_HOURS || '72', 10);
  const thresholdDate = new Date();
  thresholdDate.setHours(thresholdDate.getHours() - hours);
  return thresholdDate;
};

/**
 * Build a Mongoose filter object from query params.
 * @param {object} query
 * @returns {object}
 */
const buildFilter = (query) => {
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.currency) filter.currency = query.currency.toUpperCase();
  if (query.country) filter.country = query.country.toUpperCase();
  if (query.customerId) filter.customerId = query.customerId;
  if (query.reviewStatus) filter.reviewStatus = query.reviewStatus;

  if (query.minAmount !== undefined || query.maxAmount !== undefined) {
    filter.amount = {};
    if (query.minAmount !== undefined) filter.amount.$gte = Number(query.minAmount);
    if (query.maxAmount !== undefined) filter.amount.$lte = Number(query.maxAmount);
  }

  return filter;
};

/**
 * Build a Mongoose sort object from query params.
 * @param {object} query
 * @returns {object}
 */
const buildSort = (query) => {
  const { sortBy = 'createdAt', sortOrder = 'desc' } = query;
  return { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
};

class PaymentService {
  /**
   * Get all payments with filters and pagination.
   */
  async getAllPayments(query = {}) {
    const { page, limit, skip } = getPagination(query);
    const filter = buildFilter(query);
    const sort = buildSort(query);

    const { data, total } = await paymentRepository.findAll(filter, { skip, limit, sort });
    const meta = buildPaginationMeta(total, page, limit);

    return { data, meta };
  }

  /**
   * Get a single payment by ID (MongoDB _id or paymentId).
   */
  async getPaymentById(id) {
    const payment = await paymentRepository.findById(id);
    if (!payment) {
      throw ApiError.notFound(`Payment not found: ${id}`);
    }
    return payment;
  }

  /**
   * Create a new payment and compute its initial risk score.
   */
  async createPayment(data) {
    const thresholdDate = getThresholdDate();
    const abandonedCount = await paymentRepository.countAbandonedByCustomer(
      data.customerId,
      thresholdDate
    );

    const { score, level } = calculateRisk(data, abandonedCount);

    const payment = await paymentRepository.create({
      ...data,
      riskScore: score,
      riskLevel: level,
    });

    return payment;
  }

  /**
   * Update a payment by ID.
   */
  async updatePayment(id, updateData) {
    // Prevent overwriting risk fields directly — they are computed
    delete updateData.riskScore;
    delete updateData.riskLevel;

    const payment = await paymentRepository.update(id, updateData);
    if (!payment) {
      throw ApiError.notFound(`Payment not found: ${id}`);
    }
    return payment;
  }

  /**
   * Delete a payment by ID.
   */
  async deletePayment(id) {
    const payment = await paymentRepository.delete(id);
    if (!payment) {
      throw ApiError.notFound(`Payment not found: ${id}`);
    }
    return payment;
  }

  /**
   * Get all payments that qualify as abandoned.
   */
  async getAbandonedPayments(query = {}) {
    const { page, limit, skip } = getPagination(query);
    const thresholdDate = getThresholdDate();
    const { data, total } = await paymentRepository.findAbandoned(thresholdDate, { skip, limit });
    const meta = buildPaginationMeta(total, page, limit);

    return { data, meta };
  }

  /**
   * Batch-mark all qualifying payments as ABANDONED and recompute risk.
   * @returns {{ marked: number }}
   */
  async markAbandonedPayments() {
    const thresholdDate = getThresholdDate();
    const { data } = await paymentRepository.findAbandoned(thresholdDate, { limit: 1000 });
    const ids = data.map((p) => p.paymentId);

    if (ids.length === 0) {
      return { marked: 0 };
    }

    const marked = await paymentRepository.markAsAbandoned(ids);
    return { marked };
  }

  /**
   * Calculate and return risk score for a single payment.
   */
  async getPaymentRisk(id) {
    const payment = await this.getPaymentById(id);
    const thresholdDate = getThresholdDate();
    const abandonedCount = await paymentRepository.countAbandonedByCustomer(
      payment.customerId,
      thresholdDate
    );

    const { score, level, breakdown } = calculateRisk(payment, abandonedCount);

    // Persist updated risk to DB
    await paymentRepository.update(id, { riskScore: score, riskLevel: level });

    return {
      paymentId: payment.paymentId,
      customerId: payment.customerId,
      amount: payment.amount,
      status: payment.status,
      riskScore: score,
      riskLevel: level,
      breakdown,
    };
  }
}

module.exports = new PaymentService();
