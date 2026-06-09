'use strict';

const paymentRepository = require('../repositories/payment.repository');

class AnalyticsService {
  /**
   * Get dashboard counts: total by each payment status.
   * @returns {{ authorized, captured, voided, abandoned }}
   */
  async getDashboard() {
    return paymentRepository.getDashboardCounts();
  }

  /**
   * Aggregate payment stats grouped by currency.
   * @returns {object[]}
   */
  async getByCurrency() {
    return paymentRepository.aggregateByCurrency();
  }

  /**
   * Aggregate payment stats grouped by country.
   * @returns {object[]}
   */
  async getByCountry() {
    return paymentRepository.aggregateByCountry();
  }

  /**
   * Aggregate risk summary grouped by risk level.
   * @returns {object[]}
   */
  async getRiskSummary() {
    return paymentRepository.aggregateByRisk();
  }
}

module.exports = new AnalyticsService();
