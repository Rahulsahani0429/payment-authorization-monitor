'use strict';

const { validationResult } = require('express-validator');
const { sendError } = require('../utils/response');

/**
 * Middleware that reads express-validator results and
 * returns a 400 response if any validation errors exist.
 * Place after your validation rule chains in route definitions.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
      value: err.value,
    }));

    return sendError(res, 400, 'Validation failed', formattedErrors);
  }

  return next();
};

module.exports = validate;
