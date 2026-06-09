'use strict';

const multer = require('multer');
const ApiError = require('../utils/ApiError');

// Use memory storage — we parse the buffer directly, no disk writes
const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const allowed = ['text/csv', 'application/vnd.ms-excel', 'text/plain'];
  if (allowed.includes(file.mimetype) || file.originalname.endsWith('.csv')) {
    cb(null, true);
  } else {
    cb(ApiError.badRequest('Only CSV files are accepted (.csv)'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },
});

module.exports = upload;
