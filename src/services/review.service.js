'use strict';

const paymentRepository = require('../repositories/payment.repository');
const ApiError = require('../utils/ApiError');
const { REVIEW_STATUS } = require('../models/payment.model');

// Define allowed review status transitions
const ALLOWED_TRANSITIONS = {
  [REVIEW_STATUS.PENDING]: [REVIEW_STATUS.UNDER_REVIEW],
  [REVIEW_STATUS.UNDER_REVIEW]: [REVIEW_STATUS.RESOLVED, REVIEW_STATUS.PENDING],
  [REVIEW_STATUS.RESOLVED]: [],
};

class ReviewService {
  /**
   * Update the review status of a payment.
   * Enforces valid state transitions.
   *
   * @param {string} id - Payment ID (MongoDB _id or paymentId)
   * @param {string} newStatus - Target review status
   * @param {string} [notes] - Optional review notes
   * @returns {Payment}
   */
  async updateReview(id, newStatus, notes) {
    // Fetch current state
    const payment = await paymentRepository.findById(id);
    if (!payment) {
      throw ApiError.notFound(`Payment not found: ${id}`);
    }

    const currentStatus = payment.reviewStatus;

    // Check if transition is allowed
    const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];
    if (!allowedNext.includes(newStatus)) {
      throw ApiError.badRequest(
        `Invalid review status transition: '${currentStatus}' → '${newStatus}'. ` +
          `Allowed transitions: ${allowedNext.length ? allowedNext.join(', ') : 'none (terminal state)'}`
      );
    }

    const updateData = { reviewStatus: newStatus };
    if (notes !== undefined) {
      updateData.reviewNotes = notes;
    }

    const updated = await paymentRepository.update(id, updateData);
    return updated;
  }
}

module.exports = new ReviewService();
