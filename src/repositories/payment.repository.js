'use strict';

const { Payment, PAYMENT_STATUS } = require('../models/payment.model');

class PaymentRepository {
  /**
   * Find all payments with optional filters and pagination.
   * @param {object} filters - Mongoose query filter object
   * @param {object} options - { skip, limit, sort }
   * @returns {{ data: Payment[], total: number }}
   */
  async findAll(filters = {}, options = {}) {
    const { skip = 0, limit = 20, sort = { createdAt: -1 } } = options;

    const [data, total] = await Promise.all([
      Payment.find(filters).sort(sort).skip(skip).limit(limit).lean(),
      Payment.countDocuments(filters),
    ]);

    return { data, total };
  }

  /**
   * Find a single payment by its MongoDB _id or paymentId.
   * @param {string} id - MongoDB _id or paymentId string
   * @returns {Payment|null}
   */
  async findById(id) {
    // Try MongoDB ObjectId first, then paymentId
    const isObjectId = /^[a-f\d]{24}$/i.test(id);
    if (isObjectId) {
      return Payment.findById(id).lean();
    }
    return Payment.findOne({ paymentId: id }).lean();
  }

  /**
   * Find all payments with AUTHORIZED status where capturedAt and voidedAt are null
   * and authorizedAt is older than the threshold date.
   * @param {Date} thresholdDate - Date before which payments are considered abandoned
   * @param {object} options - { skip, limit }
   * @returns {{ data: Payment[], total: number }}
   */
  async findAbandoned(thresholdDate, options = {}) {
    const { skip = 0, limit = 20 } = options;

    const filter = {
      status: PAYMENT_STATUS.AUTHORIZED,
      capturedAt: null,
      voidedAt: null,
      authorizedAt: { $lt: thresholdDate },
    };

    const [data, total] = await Promise.all([
      Payment.find(filter).sort({ authorizedAt: 1 }).skip(skip).limit(limit).lean(),
      Payment.countDocuments(filter),
    ]);

    return { data, total };
  }

  /**
   * Count abandoned payments for a specific customer.
   * @param {string} customerId
   * @param {Date} thresholdDate
   * @returns {number}
   */
  async countAbandonedByCustomer(customerId, thresholdDate) {
    return Payment.countDocuments({
      customerId,
      status: { $in: [PAYMENT_STATUS.AUTHORIZED, PAYMENT_STATUS.ABANDONED] },
      capturedAt: null,
      voidedAt: null,
      authorizedAt: { $lt: thresholdDate },
    });
  }

  /**
   * Create a new payment document.
   * @param {object} data
   * @returns {Payment}
   */
  async create(data) {
    const payment = new Payment(data);
    return payment.save();
  }

  /**
   * Update a payment by id (MongoDB _id or paymentId).
   * @param {string} id
   * @param {object} updateData
   * @returns {Payment|null}
   */
  async update(id, updateData) {
    const isObjectId = /^[a-f\d]{24}$/i.test(id);
    const filter = isObjectId ? { _id: id } : { paymentId: id };

    return Payment.findOneAndUpdate(filter, { $set: updateData }, { new: true, runValidators: true }).lean();
  }

  /**
   * Delete a payment by id (MongoDB _id or paymentId).
   * @param {string} id
   * @returns {Payment|null}
   */
  async delete(id) {
    const isObjectId = /^[a-f\d]{24}$/i.test(id);
    const filter = isObjectId ? { _id: id } : { paymentId: id };
    return Payment.findOneAndDelete(filter).lean();
  }

  /**
   * Bulk insert payments (used by import service).
   * @param {object[]} records
   * @returns {{ insertedCount: number, errors: object[] }}
   */
  async bulkInsert(records) {
    const result = await Payment.insertMany(records, { ordered: false }).catch((err) => {
      if (err.name === 'MongoBulkWriteError') {
        return err;
      }
      throw err;
    });

    if (result && result.insertedDocs) {
      return {
        insertedCount: result.insertedDocs.length,
        errors: (result.writeErrors || []).map((e) => ({
          index: e.index,
          reason: e.errmsg || e.message,
        })),
      };
    }

    return {
      insertedCount: Array.isArray(result) ? result.length : (result.insertedCount || 0),
      errors: [],
    };
  }

  /**
   * Dashboard: count payments grouped by status.
   * @returns {{ authorized: number, captured: number, voided: number, abandoned: number }}
   */
  async getDashboardCounts() {
    const counts = await Payment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const result = { authorized: 0, captured: 0, voided: 0, abandoned: 0 };
    counts.forEach(({ _id, count }) => {
      if (_id) result[_id.toLowerCase()] = count;
    });

    return result;
  }

  /**
   * Aggregate payments by currency.
   * @returns {object[]}
   */
  async aggregateByCurrency() {
    return Payment.aggregate([
      {
        $group: {
          _id: '$currency',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' },
          statuses: {
            $push: '$status',
          },
        },
      },
      {
        $addFields: {
          currency: '$_id',
          authorizedCount: {
            $size: {
              $filter: { input: '$statuses', cond: { $eq: ['$$this', 'AUTHORIZED'] } },
            },
          },
          capturedCount: {
            $size: {
              $filter: { input: '$statuses', cond: { $eq: ['$$this', 'CAPTURED'] } },
            },
          },
          abandonedCount: {
            $size: {
              $filter: { input: '$statuses', cond: { $eq: ['$$this', 'ABANDONED'] } },
            },
          },
        },
      },
      { $project: { _id: 0, statuses: 0 } },
      { $sort: { totalAmount: -1 } },
    ]);
  }

  /**
   * Aggregate payments by country.
   * @returns {object[]}
   */
  async aggregateByCountry() {
    return Payment.aggregate([
      {
        $group: {
          _id: '$country',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
          avgAmount: { $avg: '$amount' },
          statuses: { $push: '$status' },
        },
      },
      {
        $addFields: {
          country: '$_id',
          authorizedCount: {
            $size: {
              $filter: { input: '$statuses', cond: { $eq: ['$$this', 'AUTHORIZED'] } },
            },
          },
          abandonedCount: {
            $size: {
              $filter: { input: '$statuses', cond: { $eq: ['$$this', 'ABANDONED'] } },
            },
          },
        },
      },
      { $project: { _id: 0, statuses: 0 } },
      { $sort: { count: -1 } },
    ]);
  }

  /**
   * Aggregate payments by risk level with stats.
   * @returns {object[]}
   */
  async aggregateByRisk() {
    return Payment.aggregate([
      {
        $group: {
          _id: '$riskLevel',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          avgScore: { $avg: '$riskScore' },
          avgAmount: { $avg: '$amount' },
        },
      },
      {
        $addFields: { riskLevel: '$_id' },
      },
      { $project: { _id: 0 } },
      { $sort: { avgScore: -1 } },
    ]);
  }

  /**
   * Batch update status of multiple payments to ABANDONED.
   * @param {string[]} paymentIds - Array of paymentId strings
   * @returns {number} Number of documents updated
   */
  async markAsAbandoned(paymentIds) {
    const result = await Payment.updateMany(
      { paymentId: { $in: paymentIds } },
      { $set: { status: PAYMENT_STATUS.ABANDONED } }
    );
    return result.modifiedCount;
  }
}

module.exports = new PaymentRepository();
