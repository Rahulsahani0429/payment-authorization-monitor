'use strict';

/**
 * Seed Script — Payment Hold Monitor
 *
 * Generates 120+ realistic payment records with a mix of:
 *   - AUTHORIZED (some within threshold, some abandoned)
 *   - CAPTURED
 *   - VOIDED
 *
 * Usage:
 *   npm run seed
 *   node scripts/seed.js
 */

require('dotenv').config();

const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const { Payment, PAYMENT_STATUS, REVIEW_STATUS } = require('../src/models/payment.model');
const { calculateRisk } = require('../src/services/risk.service');

// ─── Config ───────────────────────────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/payment_hold_monitor';
const THRESHOLD_HOURS = parseInt(process.env.ABANDON_THRESHOLD_HOURS || '72', 10);
const TOTAL_RECORDS = 120;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const randomFloat = (min, max) => Math.round((Math.random() * (max - min) + min) * 100) / 100;
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);
const randomChoice = (arr) => arr[Math.floor(Math.random() * arr.length)];

const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'INR'];
const COUNTRIES = ['US', 'GB', 'DE', 'FR', 'CA', 'AU', 'JP', 'IN', 'SG', 'AE'];
const CUSTOMER_IDS = Array.from({ length: 30 }, (_, i) => `cust_${String(i + 1).padStart(4, '0')}`);

// ─── Record Generators ────────────────────────────────────────────────────────

/** Generate a CAPTURED payment (completed, no hold issue) */
const makeCaptured = () => {
  const authorizedAt = hoursAgo(randomInt(1, 500));
  const capturedAt = new Date(authorizedAt.getTime() + randomInt(1, 24) * 60 * 60 * 1000);
  const amount = randomFloat(10, 8000);
  const customerId = randomChoice(CUSTOMER_IDS);

  const { score, level } = calculateRisk({ amount, authorizedAt, status: PAYMENT_STATUS.CAPTURED }, 0);

  return {
    paymentId: `pay_${uuidv4().replace(/-/g, '').substring(0, 16)}`,
    customerId,
    amount,
    currency: randomChoice(CURRENCIES),
    country: randomChoice(COUNTRIES),
    status: PAYMENT_STATUS.CAPTURED,
    authorizedAt,
    capturedAt,
    voidedAt: null,
    reviewStatus: REVIEW_STATUS.RESOLVED,
    riskScore: score,
    riskLevel: level,
  };
};

/** Generate a VOIDED payment */
const makeVoided = () => {
  const authorizedAt = hoursAgo(randomInt(1, 300));
  const voidedAt = new Date(authorizedAt.getTime() + randomInt(1, 48) * 60 * 60 * 1000);
  const amount = randomFloat(50, 5000);
  const customerId = randomChoice(CUSTOMER_IDS);

  const { score, level } = calculateRisk({ amount, authorizedAt, status: PAYMENT_STATUS.VOIDED }, 0);

  return {
    paymentId: `pay_${uuidv4().replace(/-/g, '').substring(0, 16)}`,
    customerId,
    amount,
    currency: randomChoice(CURRENCIES),
    country: randomChoice(COUNTRIES),
    status: PAYMENT_STATUS.VOIDED,
    authorizedAt,
    capturedAt: null,
    voidedAt,
    reviewStatus: randomChoice([REVIEW_STATUS.PENDING, REVIEW_STATUS.RESOLVED]),
    riskScore: score,
    riskLevel: level,
  };
};

/** Generate a healthy AUTHORIZED payment (within threshold — NOT abandoned) */
const makeAuthorizedRecent = () => {
  const authorizedAt = hoursAgo(randomInt(1, THRESHOLD_HOURS - 1));
  const amount = randomFloat(100, 10000);
  const customerId = randomChoice(CUSTOMER_IDS);

  const { score, level } = calculateRisk({ amount, authorizedAt, status: PAYMENT_STATUS.AUTHORIZED }, 0);

  return {
    paymentId: `pay_${uuidv4().replace(/-/g, '').substring(0, 16)}`,
    customerId,
    amount,
    currency: randomChoice(CURRENCIES),
    country: randomChoice(COUNTRIES),
    status: PAYMENT_STATUS.AUTHORIZED,
    authorizedAt,
    capturedAt: null,
    voidedAt: null,
    reviewStatus: REVIEW_STATUS.PENDING,
    riskScore: score,
    riskLevel: level,
  };
};

/** Generate an ABANDONED payment (beyond threshold, never captured/voided) */
const makeAbandoned = (abandonedCountForCustomer = 0) => {
  // Deliberately place authorizedAt well beyond the threshold
  const authorizedAt = hoursAgo(randomInt(THRESHOLD_HOURS + 1, 500));
  const amount = randomFloat(200, 12000);
  const customerId = randomChoice(CUSTOMER_IDS);

  const { score, level } = calculateRisk(
    { amount, authorizedAt, status: PAYMENT_STATUS.AUTHORIZED },
    abandonedCountForCustomer
  );

  return {
    paymentId: `pay_${uuidv4().replace(/-/g, '').substring(0, 16)}`,
    customerId,
    amount,
    currency: randomChoice(CURRENCIES),
    country: randomChoice(COUNTRIES),
    status: PAYMENT_STATUS.AUTHORIZED,  // Still AUTHORIZED — qualifies as abandoned
    authorizedAt,
    capturedAt: null,
    voidedAt: null,
    reviewStatus: randomChoice([REVIEW_STATUS.PENDING, REVIEW_STATUS.UNDER_REVIEW]),
    riskScore: score,
    riskLevel: level,
  };
};

/** Generate a formally-marked ABANDONED payment */
const makeMarkedAbandoned = () => {
  const authorizedAt = hoursAgo(randomInt(THRESHOLD_HOURS + 24, 600));
  const amount = randomFloat(500, 15000);
  const customerId = randomChoice(CUSTOMER_IDS);

  const { score, level } = calculateRisk(
    { amount, authorizedAt, status: PAYMENT_STATUS.ABANDONED },
    randomInt(1, 5)
  );

  return {
    paymentId: `pay_${uuidv4().replace(/-/g, '').substring(0, 16)}`,
    customerId,
    amount,
    currency: randomChoice(CURRENCIES),
    country: randomChoice(COUNTRIES),
    status: PAYMENT_STATUS.ABANDONED,
    authorizedAt,
    capturedAt: null,
    voidedAt: null,
    reviewStatus: randomChoice(Object.values(REVIEW_STATUS)),
    riskScore: score,
    riskLevel: level,
  };
};

// ─── Main Seeder ──────────────────────────────────────────────────────────────
const seed = async () => {
  console.log('🌱 Payment Hold Monitor — Seed Script');
  console.log(`📡 Connecting to: ${MONGODB_URI}`);

  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB\n');

  // Clear existing data
  const deleted = await Payment.deleteMany({});
  console.log(`🗑️  Cleared ${deleted.deletedCount} existing records`);

  const records = [];

  // Distribution:
  //   35 CAPTURED
  //   20 VOIDED
  //   20 AUTHORIZED (recent — not abandoned)
  //   25 AUTHORIZED (beyond threshold — qualify as abandoned)
  //   20 ABANDONED (formally marked)

  console.log('⚙️  Generating records...');

  for (let i = 0; i < 35; i++) records.push(makeCaptured());
  for (let i = 0; i < 20; i++) records.push(makeVoided());
  for (let i = 0; i < 20; i++) records.push(makeAuthorizedRecent());

  // 25 abandoned-qualifying payments (mix of abandon counts for risk variety)
  for (let i = 0; i < 25; i++) {
    records.push(makeAbandoned(i < 8 ? randomInt(4, 8) : randomInt(0, 3)));
  }

  for (let i = 0; i < 20; i++) records.push(makeMarkedAbandoned());

  console.log(`📝 Inserting ${records.length} records...`);

  await Payment.insertMany(records, { ordered: false });

  // Summary
  const counts = await Payment.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const riskCounts = await Payment.aggregate([
    { $group: { _id: '$riskLevel', count: { $sum: 1 } } },
  ]);

  console.log('\n✅ Seed complete!\n');
  console.log('📊 Status breakdown:');
  counts.forEach(({ _id, count }) => console.log(`   ${_id}: ${count}`));

  console.log('\n🎯 Risk level breakdown:');
  riskCounts.forEach(({ _id, count }) => console.log(`   ${_id}: ${count}`));

  console.log(`\n📦 Total records: ${records.length}`);

  await mongoose.connection.close();
  console.log('\n👋 Done. Connection closed.');
  process.exit(0);
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
