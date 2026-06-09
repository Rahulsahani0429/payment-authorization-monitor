# 💳 Payment Hold Monitor

A **production-ready** Node.js + Express.js + MongoDB backend that detects abandoned payment authorization holds — payments that were authorized but never captured or voided within a configurable time threshold.

---

## 📑 Table of Contents

- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Quick Start (Docker)](#quick-start-docker)
- [Local Development](#local-development)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Risk Scoring Logic](#risk-scoring-logic)
- [Abandonment Detection Logic](#abandonment-detection-logic)
- [Review Workflow](#review-workflow)
- [CSV Import Format](#csv-import-format)
- [Seed Script](#seed-script)

---

## Project Overview

| Feature | Details |
|---|---|
| **Runtime** | Node.js 18+ |
| **Framework** | Express.js 4 |
| **Database** | MongoDB 6 + Mongoose 8 |
| **Documentation** | Swagger / OpenAPI 3.0 |
| **Containerization** | Docker + Docker Compose |
| **Validation** | express-validator |
| **Logging** | Morgan |
| **CSV Import** | csv-parse + Multer |

---

## Architecture

```
src/
├── config/
│   ├── database.js         # Mongoose connection with retry & events
│   └── swagger.js          # OpenAPI 3.0 specification
├── controllers/
│   ├── health.controller.js
│   ├── payment.controller.js
│   ├── analytics.controller.js
│   └── import.controller.js
├── services/
│   ├── payment.service.js  # Core business logic
│   ├── risk.service.js     # Risk scoring engine (pure functions)
│   ├── analytics.service.js
│   ├── import.service.js   # CSV parsing & bulk insert
│   └── review.service.js   # Review state machine
├── repositories/
│   └── payment.repository.js  # All Mongoose queries & aggregations
├── models/
│   └── payment.model.js    # Mongoose schema + indexes
├── routes/
│   ├── index.js
│   ├── payment.routes.js
│   ├── analytics.routes.js
│   └── import.routes.js
├── middleware/
│   ├── errorHandler.js     # Centralized error middleware
│   ├── validate.js         # express-validator runner
│   └── upload.js           # Multer CSV upload
├── validations/
│   └── payment.validation.js
├── utils/
│   ├── ApiError.js         # Custom error class
│   ├── response.js         # Standard response helpers
│   └── pagination.js       # Pagination utilities
├── app.js                  # Express app setup
└── server.js               # Entry point + graceful shutdown
scripts/
└── seed.js                 # 120+ sample records
```

### Request Flow

```
HTTP Request
    │
    ▼
Middleware (helmet, cors, morgan, body-parser)
    │
    ▼
Route → Validation Rules → validate() middleware
    │
    ▼
Controller (HTTP layer only)
    │
    ▼
Service (business logic, orchestration)
    │
    ▼
Repository (data access, Mongoose queries)
    │
    ▼
MongoDB
    │
    ▼ (error path)
errorHandler middleware
```

---

## Quick Start (Docker)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

```bash
# 1. Clone and enter the project
git clone <repo-url>
cd payment-hold-monitor

# 2. Start all services
docker-compose up

# Application: http://localhost:3000
# Swagger UI:  http://localhost:3000/api-docs
# Health:      http://localhost:3000/health
```

To seed the database inside Docker:
```bash
docker-compose exec app node scripts/seed.js
```

---

## Local Development

### Prerequisites
- Node.js 18+
- MongoDB 6 running locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your local MongoDB URI

# 3. Seed sample data
npm run seed

# 4. Start development server (with hot reload)
npm run dev

# 5. Open Swagger UI
open http://localhost:3000/api-docs
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | HTTP server port |
| `MONGODB_URI` | `mongodb://localhost:27017/payment_hold_monitor` | MongoDB connection string |
| `ABANDON_THRESHOLD_HOURS` | `72` | Hours before a hold is considered abandoned |
| `NODE_ENV` | `development` | Environment (`development`, `production`, `test`) |
| `CORS_ORIGIN` | `*` | CORS allowed origin |

---

## API Documentation

Interactive Swagger UI is available at **`/api-docs`** when the server is running.

### Endpoint Summary

#### Health

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service + DB health check |

#### Payments

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/payments` | List all payments (paginated, filterable) |
| `GET` | `/api/payments/abandoned` | List abandonment-qualified holds |
| `POST` | `/api/payments/mark-abandoned` | Batch-mark abandoned holds |
| `GET` | `/api/payments/:id` | Get payment by ID |
| `GET` | `/api/payments/:id/risk` | Compute risk score |
| `POST` | `/api/payments` | Create payment |
| `PUT` | `/api/payments/:id` | Update payment |
| `DELETE` | `/api/payments/:id` | Delete payment |
| `POST` | `/api/payments/:id/review` | Update review status |

#### Analytics

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/dashboard` | Status counts dashboard |
| `GET` | `/api/analytics/currency` | Aggregation by currency |
| `GET` | `/api/analytics/country` | Aggregation by country |
| `GET` | `/api/analytics/risk-summary` | Risk level distribution |

#### Import

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/import` | Bulk import from CSV |

### Query Parameters (GET /api/payments)

| Param | Type | Description |
|---|---|---|
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (default: 20, max: 100) |
| `status` | string | Filter: `AUTHORIZED`, `CAPTURED`, `VOIDED`, `ABANDONED` |
| `currency` | string | Filter by 3-letter currency code |
| `country` | string | Filter by 2-3 letter country code |
| `customerId` | string | Filter by customer ID |
| `reviewStatus` | string | Filter: `PENDING`, `UNDER_REVIEW`, `RESOLVED` |
| `minAmount` | number | Minimum payment amount |
| `maxAmount` | number | Maximum payment amount |
| `sortBy` | string | `amount`, `authorizedAt`, `createdAt`, `riskScore` |
| `sortOrder` | string | `asc` or `desc` (default: `desc`) |

---

## Risk Scoring Logic

The risk engine is a pure function located in `src/services/risk.service.js`.

### Scoring Rules

| Condition | Points Added |
|---|---|
| `amount > 5000` | +30 |
| `hoursOpen > 72` | +25 |
| `hoursOpen > 120` | +20 (stacks with above) |
| `customerAbandonedCount > 3` | +25 |

> **Note:** The 72h and 120h rules **stack**. A payment open for 130 hours earns +45 points from hours alone.

### Risk Levels

| Score Range | Level |
|---|---|
| 0 – 39 | 🟢 LOW |
| 40 – 69 | 🟡 MEDIUM |
| 70+ | 🔴 HIGH |

### Score Breakdown Example

```json
{
  "riskScore": 80,
  "riskLevel": "HIGH",
  "breakdown": {
    "amountPoints": 30,
    "hoursOpenPoints": 45,
    "abandonedCountPoints": 25,
    "hoursOpen": 132.5
  }
}
```

---

## Abandonment Detection Logic

A payment is classified as **abandoned** when **all** of the following are true:

1. `status == "AUTHORIZED"`
2. `capturedAt == null`
3. `voidedAt == null`
4. `authorizedAt < (now - ABANDON_THRESHOLD_HOURS)`

The threshold is controlled by the `ABANDON_THRESHOLD_HOURS` environment variable (default: **72 hours**).

### Detection Endpoints

- **`GET /api/payments/abandoned`** — Returns all payments that currently qualify as abandoned (live query).
- **`POST /api/payments/mark-abandoned`** — Batch-updates all qualifying payments, setting `status = "ABANDONED"`.

---

## Review Workflow

Payments have a `reviewStatus` field with enforced state machine transitions:

```
PENDING ──────► UNDER_REVIEW ──────► RESOLVED
                     │
                     └──────────────► PENDING  (can revert)
```

- **RESOLVED** is a terminal state — no further transitions allowed.
- Transitions are enforced by `src/services/review.service.js`.
- Update via: `POST /api/payments/:id/review`

```json
{
  "reviewStatus": "UNDER_REVIEW",
  "notes": "Customer contacted — awaiting confirmation"
}
```

---

## CSV Import Format

Upload a CSV file to `POST /api/import` using `multipart/form-data` with field name `file`.

### Required Columns

| Column | Type | Example |
|---|---|---|
| `paymentId` | string | `pay_abc123` |
| `customerId` | string | `cust_0001` |
| `amount` | number | `1500.00` |
| `currency` | string (3-letter) | `USD` |
| `country` | string (2-3 letter) | `US` |
| `authorizedAt` | ISO8601 date | `2024-01-15T10:30:00Z` |

### Optional Columns

| Column | Default |
|---|---|
| `status` | `AUTHORIZED` |
| `capturedAt` | `null` |
| `voidedAt` | `null` |
| `reviewStatus` | `PENDING` |
| `customerAbandonedCount` | `0` |

### Sample CSV

```csv
paymentId,customerId,amount,currency,country,status,authorizedAt,capturedAt
pay_import001,cust_0001,1200.00,USD,US,AUTHORIZED,2024-01-10T08:00:00Z,
pay_import002,cust_0002,450.50,EUR,DE,CAPTURED,2024-01-11T09:00:00Z,2024-01-11T10:00:00Z
```

### Import Response

```json
{
  "success": true,
  "message": "Import complete: 2 of 2 records inserted",
  "data": {
    "total": 2,
    "inserted": 2,
    "skipped": 0,
    "errors": []
  }
}
```

---

## Seed Script

```bash
npm run seed
```

Generates **120 sample payments**:

| Status | Count |
|---|---|
| CAPTURED | 35 |
| VOIDED | 20 |
| AUTHORIZED (recent) | 20 |
| AUTHORIZED (abandoned-qualifying) | 25 |
| ABANDONED | 20 |

---

## Project Dependencies

| Package | Purpose |
|---|---|
| `express` | HTTP framework |
| `mongoose` | MongoDB ODM |
| `dotenv` | Environment config |
| `morgan` | HTTP request logger |
| `helmet` | Security headers |
| `cors` | Cross-origin requests |
| `express-validator` | Request validation |
| `swagger-jsdoc` | OpenAPI spec generation |
| `swagger-ui-express` | Swagger UI server |
| `multer` | File upload handling |
| `csv-parse` | CSV parsing |
| `uuid` | UUID generation |

---

## License

ISC
