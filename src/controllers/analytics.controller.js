'use strict';

const analyticsService = require('../services/analytics.service');
const { sendSuccess } = require('../utils/response');

/**
 * GET /api/dashboard
 * Returns payment counts grouped by status.
 */
const getDashboard = async (_req, res, next) => {
  try {
    const data = await analyticsService.getDashboard();
    return sendSuccess(res, 200, 'Dashboard data retrieved', data);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/currency
 * Payment stats grouped by currency.
 */
const getByCurrency = async (_req, res, next) => {
  try {
    const data = await analyticsService.getByCurrency();
    return sendSuccess(res, 200, 'Currency analytics retrieved', data);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/country
 * Payment stats grouped by country.
 */
const getByCountry = async (_req, res, next) => {
  try {
    const data = await analyticsService.getByCountry();
    return sendSuccess(res, 200, 'Country analytics retrieved', data);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/risk-summary
 * Risk distribution summary.
 */
const getRiskSummary = async (_req, res, next) => {
  try {
    const data = await analyticsService.getRiskSummary();
    return sendSuccess(res, 200, 'Risk summary retrieved', data);
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboard, getByCurrency, getByCountry, getRiskSummary };
