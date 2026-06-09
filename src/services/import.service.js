'use strict';

const { parse } = require('csv-parse/sync');
const paymentRepository = require('../repositories/payment.repository');
const { calculateRisk } = require('./risk.service');
const { PAYMENT_STATUS, REVIEW_STATUS } = require('../models/payment.model');

// Required CSV columns
const REQUIRED_COLUMNS = ['paymentId', 'customerId', 'amount', 'currency', 'country', 'authorizedAt'];

// Valid status values
const VALID_STATUSES = Object.values(PAYMENT_STATUS);
const VALID_REVIEW_STATUSES = Object.values(REVIEW_STATUS);

/**
 * Validate and transform a raw CSV row into a payment document.
 * @param {object} row - Raw CSV row object
 * @param {number} rowIndex - 1-based row number (for error messages)
 * @returns {{ record: object|null, error: string|null }}
 */
const parseRow = (row, rowIndex) => {
  // Check required columns
  for (const col of REQUIRED_COLUMNS) {
    if (!row[col] || String(row[col]).trim() === '') {
      return { record: null, error: `Row ${rowIndex}: missing required field '${col}'` };
    }
  }

  const amount = parseFloat(row.amount);
  if (isNaN(amount) || amount <= 0) {
    return { record: null, error: `Row ${rowIndex}: 'amount' must be a positive number` };
  }

  const authorizedAt = new Date(row.authorizedAt);
  if (isNaN(authorizedAt.getTime())) {
    return { record: null, error: `Row ${rowIndex}: 'authorizedAt' is not a valid date` };
  }

  const status = row.status ? String(row.status).trim().toUpperCase() : PAYMENT_STATUS.AUTHORIZED;
  if (!VALID_STATUSES.includes(status)) {
    return { record: null, error: `Row ${rowIndex}: invalid 'status' value '${row.status}'` };
  }

  const reviewStatus = row.reviewStatus
    ? String(row.reviewStatus).trim().toUpperCase()
    : REVIEW_STATUS.PENDING;
  if (!VALID_REVIEW_STATUSES.includes(reviewStatus)) {
    return {
      record: null,
      error: `Row ${rowIndex}: invalid 'reviewStatus' value '${row.reviewStatus}'`,
    };
  }

  const capturedAt = row.capturedAt ? new Date(row.capturedAt) : null;
  const voidedAt = row.voidedAt ? new Date(row.voidedAt) : null;

  // Quick risk calculation for import
  const { score, level } = calculateRisk(
    { amount, authorizedAt, status },
    parseInt(row.customerAbandonedCount || '0', 10)
  );

  return {
    record: {
      paymentId: String(row.paymentId).trim(),
      customerId: String(row.customerId).trim(),
      amount,
      currency: String(row.currency).trim().toUpperCase().substring(0, 3),
      country: String(row.country).trim().toUpperCase().substring(0, 3),
      status,
      authorizedAt,
      capturedAt: capturedAt && !isNaN(capturedAt) ? capturedAt : null,
      voidedAt: voidedAt && !isNaN(voidedAt) ? voidedAt : null,
      reviewStatus,
      riskScore: score,
      riskLevel: level,
    },
    error: null,
  };
};

class ImportService {
  /**
   * Parse a CSV buffer and bulk-insert records into MongoDB.
   * @param {Buffer} buffer - CSV file buffer
   * @returns {{ total, inserted, skipped, errors }}
   */
  async importFromCsv(buffer) {
    // Parse CSV from buffer
    let rows;
    try {
      rows = parse(buffer, {
        columns: true,          // Use first row as headers
        skip_empty_lines: true,
        trim: true,
        relax_quotes: true,
      });
    } catch (parseErr) {
      throw new Error(`CSV parse error: ${parseErr.message}`);
    }

    if (!rows || rows.length === 0) {
      return { total: 0, inserted: 0, skipped: 0, errors: ['CSV file is empty or has no data rows'] };
    }

    const records = [];
    const errors = [];

    rows.forEach((row, idx) => {
      const { record, error } = parseRow(row, idx + 2); // +2 for header row and 1-indexing
      if (error) {
        errors.push({ row: idx + 2, reason: error });
      } else {
        records.push(record);
      }
    });

    let inserted = 0;
    const insertErrors = [];

    if (records.length > 0) {
      const bulkResult = await paymentRepository.bulkInsert(records);
      inserted = bulkResult.insertedCount;
      bulkResult.errors.forEach((e) => {
        insertErrors.push({ row: e.index + 2, reason: e.reason });
      });
    }

    return {
      total: rows.length,
      inserted,
      skipped: rows.length - inserted,
      errors: [...errors, ...insertErrors],
    };
  }
}

module.exports = new ImportService();
