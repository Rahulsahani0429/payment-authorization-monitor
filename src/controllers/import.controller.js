'use strict';

const importService = require('../services/import.service');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');

/**
 * POST /api/import
 * Upload a CSV file and import payment records into MongoDB.
 */
const importPayments = async (req, res, next) => {
  try {
    if (!req.file) {
      throw ApiError.badRequest('No CSV file uploaded. Use multipart/form-data with field name "file".');
    }

    const summary = await importService.importFromCsv(req.file.buffer);

    const statusCode = summary.inserted > 0 ? 200 : 422;
    const message =
      summary.inserted > 0
        ? `Import complete: ${summary.inserted} of ${summary.total} records inserted`
        : 'Import failed: no records were inserted';

    return sendSuccess(res, statusCode, message, summary);
  } catch (err) {
    next(err);
  }
};

module.exports = { importPayments };
