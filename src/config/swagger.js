'use strict';

/**
 * OpenAPI 3.0 specification — built as a plain JS object.
 * No swagger-jsdoc parsing needed; all paths defined inline here.
 * This avoids the ajv/Node.js 22 compatibility issue with swagger-jsdoc.
 */

const buildSpec = () => ({
  openapi: '3.0.0',
  info: {
    title: 'Payment Hold Monitor API',
    version: '1.0.0',
    description: [
      '## Payment Hold Monitor',
      '',
      'A production-ready API to detect **abandoned payment authorization holds** —',
      'payments that were authorized but never captured or voided within a configurable time threshold.',
      '',
      '### Features',
      '- 🔍 Abandoned hold detection with configurable threshold',
      '- 📊 Risk scoring engine (LOW / MEDIUM / HIGH)',
      '- 📈 Analytics by currency, country, and risk level',
      '- 📋 Review workflow management',
      '- 📁 CSV bulk import',
      '- 📚 Full Swagger documentation',
    ].join('\n'),
    contact: { name: 'Payment Hold Monitor' },
  },
  servers: [
    {
      url: `http://localhost:${process.env.PORT || 3000}`,
      description: 'Development server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Health check endpoint' },
    { name: 'Payments', description: 'Payment CRUD and abandonment detection' },
    { name: 'Analytics', description: 'Dashboard and aggregation endpoints' },
    { name: 'Import', description: 'CSV data import' },
  ],
  components: {
    parameters: {
      pageParam: {
        in: 'query', name: 'page',
        schema: { type: 'integer', default: 1, minimum: 1 },
        description: 'Page number',
      },
      limitParam: {
        in: 'query', name: 'limit',
        schema: { type: 'integer', default: 20, minimum: 1, maximum: 100 },
        description: 'Results per page',
      },
      idParam: {
        in: 'path', name: 'id', required: true,
        schema: { type: 'string' },
        description: 'MongoDB _id or paymentId',
      },
    },
    schemas: {
      Payment: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1a2b3c4d5e6f7a8b9c0d' },
          paymentId: { type: 'string', example: 'pay_abc123' },
          customerId: { type: 'string', example: 'cust_001' },
          amount: { type: 'number', example: 1500 },
          currency: { type: 'string', example: 'USD' },
          country: { type: 'string', example: 'US' },
          status: { type: 'string', enum: ['AUTHORIZED', 'CAPTURED', 'VOIDED', 'ABANDONED'], example: 'AUTHORIZED' },
          authorizedAt: { type: 'string', format: 'date-time' },
          capturedAt: { type: 'string', format: 'date-time', nullable: true },
          voidedAt: { type: 'string', format: 'date-time', nullable: true },
          reviewStatus: { type: 'string', enum: ['PENDING', 'UNDER_REVIEW', 'RESOLVED'], example: 'PENDING' },
          riskScore: { type: 'number', example: 55 },
          riskLevel: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'], example: 'MEDIUM' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreatePaymentRequest: {
        type: 'object',
        required: ['customerId', 'amount', 'currency', 'country', 'authorizedAt'],
        properties: {
          paymentId: { type: 'string', example: 'pay_abc123' },
          customerId: { type: 'string', example: 'cust_001' },
          amount: { type: 'number', minimum: 0.01, example: 1500 },
          currency: { type: 'string', minLength: 3, maxLength: 3, example: 'USD' },
          country: { type: 'string', minLength: 2, maxLength: 3, example: 'US' },
          status: { type: 'string', enum: ['AUTHORIZED', 'CAPTURED', 'VOIDED', 'ABANDONED'], default: 'AUTHORIZED' },
          authorizedAt: { type: 'string', format: 'date-time', example: '2024-01-15T10:30:00Z' },
          capturedAt: { type: 'string', format: 'date-time', nullable: true },
          voidedAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      UpdatePaymentRequest: {
        type: 'object',
        properties: {
          customerId: { type: 'string' },
          amount: { type: 'number', minimum: 0.01 },
          currency: { type: 'string', minLength: 3, maxLength: 3 },
          country: { type: 'string', minLength: 2, maxLength: 3 },
          status: { type: 'string', enum: ['AUTHORIZED', 'CAPTURED', 'VOIDED', 'ABANDONED'] },
          capturedAt: { type: 'string', format: 'date-time', nullable: true },
          voidedAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      ReviewRequest: {
        type: 'object',
        required: ['reviewStatus'],
        properties: {
          reviewStatus: { type: 'string', enum: ['PENDING', 'UNDER_REVIEW', 'RESOLVED'], example: 'UNDER_REVIEW' },
          notes: { type: 'string', example: 'Customer contacted, awaiting confirmation' },
        },
      },
      RiskResult: {
        type: 'object',
        properties: {
          paymentId: { type: 'string' },
          customerId: { type: 'string' },
          amount: { type: 'number' },
          status: { type: 'string' },
          riskScore: { type: 'number', example: 55 },
          riskLevel: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'], example: 'MEDIUM' },
          breakdown: {
            type: 'object',
            properties: {
              amountPoints: { type: 'number' },
              hoursOpenPoints: { type: 'number' },
              abandonedCountPoints: { type: 'number' },
              hoursOpen: { type: 'number' },
            },
          },
        },
      },
      DashboardResponse: {
        type: 'object',
        properties: {
          authorized: { type: 'number', example: 10 },
          captured: { type: 'number', example: 45 },
          voided: { type: 'number', example: 5 },
          abandoned: { type: 'number', example: 3 },
        },
      },
      ImportSummary: {
        type: 'object',
        properties: {
          total: { type: 'number', example: 50 },
          inserted: { type: 'number', example: 48 },
          skipped: { type: 'number', example: 2 },
          errors: {
            type: 'array',
            items: { type: 'object', properties: { row: { type: 'number' }, reason: { type: 'string' } } },
          },
        },
      },
      ApiError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Resource not found' },
          errors: { type: 'array', items: { type: 'object' } },
        },
      },
      PaginatedPayments: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'array', items: { $ref: '#/components/schemas/Payment' } },
          pagination: {
            type: 'object',
            properties: {
              total: { type: 'number' },
              page: { type: 'number' },
              limit: { type: 'number' },
              totalPages: { type: 'number' },
              hasNextPage: { type: 'boolean' },
              hasPrevPage: { type: 'boolean' },
            },
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Application health check',
        description: 'Returns service health status including database connectivity and uptime.',
        operationId: 'getHealth',
        responses: {
          200: { description: 'Service is healthy', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { type: 'object' } } } } } },
          503: { description: 'Service is degraded' },
        },
      },
    },
    '/api/payments': {
      get: {
        tags: ['Payments'],
        summary: 'List all payments',
        description: 'Retrieve a paginated, filterable list of payments.',
        operationId: 'getAllPayments',
        parameters: [
          { $ref: '#/components/parameters/pageParam' },
          { $ref: '#/components/parameters/limitParam' },
          { in: 'query', name: 'status', schema: { type: 'string', enum: ['AUTHORIZED', 'CAPTURED', 'VOIDED', 'ABANDONED'] } },
          { in: 'query', name: 'currency', schema: { type: 'string' } },
          { in: 'query', name: 'country', schema: { type: 'string' } },
          { in: 'query', name: 'customerId', schema: { type: 'string' } },
          { in: 'query', name: 'reviewStatus', schema: { type: 'string', enum: ['PENDING', 'UNDER_REVIEW', 'RESOLVED'] } },
          { in: 'query', name: 'minAmount', schema: { type: 'number' } },
          { in: 'query', name: 'maxAmount', schema: { type: 'number' } },
          { in: 'query', name: 'sortBy', schema: { type: 'string', enum: ['amount', 'authorizedAt', 'createdAt', 'riskScore'] } },
          { in: 'query', name: 'sortOrder', schema: { type: 'string', enum: ['asc', 'desc'] } },
        ],
        responses: {
          200: { description: 'Paginated list of payments', content: { 'application/json': { schema: { $ref: '#/components/schemas/PaginatedPayments' } } } },
          400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } },
        },
      },
      post: {
        tags: ['Payments'],
        summary: 'Create a new payment',
        operationId: 'createPayment',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CreatePaymentRequest' } } } },
        responses: {
          201: { description: 'Payment created', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { $ref: '#/components/schemas/Payment' } } } } } },
          400: { description: 'Validation error' },
          409: { description: 'Duplicate paymentId' },
        },
      },
    },
    '/api/payments/abandoned': {
      get: {
        tags: ['Payments'],
        summary: 'Get abandoned payment holds',
        description: 'Returns AUTHORIZED payments with no capture/void, older than the threshold.',
        operationId: 'getAbandonedPayments',
        parameters: [{ $ref: '#/components/parameters/pageParam' }, { $ref: '#/components/parameters/limitParam' }],
        responses: { 200: { description: 'Abandoned payments', content: { 'application/json': { schema: { $ref: '#/components/schemas/PaginatedPayments' } } } } },
      },
    },
    '/api/payments/mark-abandoned': {
      post: {
        tags: ['Payments'],
        summary: 'Batch mark abandoned payments',
        description: 'Sets status=ABANDONED for all qualifying holds.',
        operationId: 'markAbandonedPayments',
        responses: { 200: { description: 'Count of payments marked' } },
      },
    },
    '/api/payments/{id}': {
      get: {
        tags: ['Payments'],
        summary: 'Get a payment by ID',
        operationId: 'getPaymentById',
        parameters: [{ $ref: '#/components/parameters/idParam' }],
        responses: {
          200: { description: 'Payment found', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { $ref: '#/components/schemas/Payment' } } } } } },
          404: { description: 'Not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } },
        },
      },
      put: {
        tags: ['Payments'],
        summary: 'Update a payment',
        operationId: 'updatePayment',
        parameters: [{ $ref: '#/components/parameters/idParam' }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdatePaymentRequest' } } } },
        responses: { 200: { description: 'Updated' }, 400: { description: 'Validation error' }, 404: { description: 'Not found' } },
      },
      delete: {
        tags: ['Payments'],
        summary: 'Delete a payment',
        operationId: 'deletePayment',
        parameters: [{ $ref: '#/components/parameters/idParam' }],
        responses: { 200: { description: 'Deleted' }, 404: { description: 'Not found' } },
      },
    },
    '/api/payments/{id}/risk': {
      get: {
        tags: ['Payments'],
        summary: 'Get risk score for a payment',
        operationId: 'getPaymentRisk',
        parameters: [{ $ref: '#/components/parameters/idParam' }],
        responses: {
          200: { description: 'Risk result', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { $ref: '#/components/schemas/RiskResult' } } } } } },
          404: { description: 'Not found' },
        },
      },
    },
    '/api/payments/{id}/review': {
      post: {
        tags: ['Payments'],
        summary: 'Update review status',
        description: 'Enforces state machine: PENDING → UNDER_REVIEW → RESOLVED.',
        operationId: 'reviewPayment',
        parameters: [{ $ref: '#/components/parameters/idParam' }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ReviewRequest' } } } },
        responses: { 200: { description: 'Review updated' }, 400: { description: 'Invalid transition' }, 404: { description: 'Not found' } },
      },
    },
    '/api/dashboard': {
      get: {
        tags: ['Analytics'],
        summary: 'Dashboard — payment status counts',
        operationId: 'getDashboard',
        responses: { 200: { description: 'Dashboard counts', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, data: { $ref: '#/components/schemas/DashboardResponse' } } } } } } },
      },
    },
    '/api/analytics/currency': {
      get: {
        tags: ['Analytics'],
        summary: 'Payments analytics by currency',
        operationId: 'getByCurrency',
        responses: { 200: { description: 'Currency aggregation' } },
      },
    },
    '/api/analytics/country': {
      get: {
        tags: ['Analytics'],
        summary: 'Payments analytics by country',
        operationId: 'getByCountry',
        responses: { 200: { description: 'Country aggregation' } },
      },
    },
    '/api/analytics/risk-summary': {
      get: {
        tags: ['Analytics'],
        summary: 'Risk level distribution summary',
        operationId: 'getRiskSummary',
        responses: { 200: { description: 'Risk summary by level' } },
      },
    },
    '/api/import': {
      post: {
        tags: ['Import'],
        summary: 'Import payments from CSV',
        description: 'Upload a CSV file (multipart/form-data, field name: file). Required columns: paymentId, customerId, amount, currency, country, authorizedAt.',
        operationId: 'importPayments',
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: { type: 'object', required: ['file'], properties: { file: { type: 'string', format: 'binary', description: 'CSV file (max 10MB)' } } },
            },
          },
        },
        responses: {
          200: { description: 'Import complete', content: { 'application/json': { schema: { type: 'object', properties: { success: { type: 'boolean' }, message: { type: 'string' }, data: { $ref: '#/components/schemas/ImportSummary' } } } } } },
          400: { description: 'No file or invalid type' },
          422: { description: 'No records inserted' },
        },
      },
    },
  },
});

module.exports = buildSpec();
