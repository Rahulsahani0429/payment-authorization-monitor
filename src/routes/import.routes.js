'use strict';

const express = require('express');
const router = express.Router();
const importController = require('../controllers/import.controller');
const upload = require('../middleware/upload');

/**
 * @swagger
 * /api/import:
 *   post:
 *     tags: [Import]
 *     summary: Import payments from CSV
 *     description: >
 *       Upload a CSV file to bulk-import payment records.
 *       The CSV must include columns: paymentId, customerId, amount, currency, country, authorizedAt.
 *       Optional columns: status, capturedAt, voidedAt, reviewStatus, customerAbandonedCount.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: CSV file (max 10MB)
 *     responses:
 *       200:
 *         description: Import completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean }
 *                 message: { type: string }
 *                 data:
 *                   $ref: '#/components/schemas/ImportSummary'
 *       400:
 *         description: No file uploaded or invalid file type
 *       422:
 *         description: Import failed — no records inserted
 */
router.post('/import', upload.single('file'), importController.importPayments);

module.exports = router;
