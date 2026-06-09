'use strict';

/**
 * Risk Scoring Engine
 *
 * Scoring Rules:
 *   Amount > 5000          → +30 points
 *   Hours open > 72        → +25 points
 *   Hours open > 120       → +20 additional points (stacks)
 *   Customer abandoned > 3 → +25 points
 *
 * Risk Levels:
 *   0–39   → LOW
 *   40–69  → MEDIUM
 *   70+    → HIGH
 */

const RISK_THRESHOLDS = {
  LOW: 40,
  MEDIUM: 70,
};

const SCORE_RULES = {
  HIGH_AMOUNT: { threshold: 5000, points: 30 },
  OVER_72_HOURS: { threshold: 72, points: 25 },
  OVER_120_HOURS: { threshold: 120, points: 20 },
  HIGH_ABANDON_COUNT: { threshold: 3, points: 25 },
};

/**
 * Convert milliseconds difference to hours.
 * @param {Date} fromDate
 * @param {Date} [toDate=now]
 * @returns {number}
 */
const getHoursOpen = (fromDate, toDate = new Date()) => {
  const diffMs = toDate - new Date(fromDate);
  return diffMs / (1000 * 60 * 60);
};

/**
 * Determine risk level from a numeric score.
 * @param {number} score
 * @returns {'LOW'|'MEDIUM'|'HIGH'}
 */
const getRiskLevel = (score) => {
  if (score >= RISK_THRESHOLDS.MEDIUM) return 'HIGH';
  if (score >= RISK_THRESHOLDS.LOW) return 'MEDIUM';
  return 'LOW';
};

/**
 * Calculate risk score and level for a payment.
 *
 * @param {object} payment - Payment document
 * @param {number} [customerAbandonedCount=0] - Number of abandoned payments by the same customer
 * @returns {{ score: number, level: string, breakdown: object }}
 */
const calculateRisk = (payment, customerAbandonedCount = 0) => {
  let score = 0;
  const breakdown = {
    amountPoints: 0,
    hoursOpenPoints: 0,
    abandonedCountPoints: 0,
    hoursOpen: 0,
  };

  // Rule 1: High amount
  if (payment.amount > SCORE_RULES.HIGH_AMOUNT.threshold) {
    score += SCORE_RULES.HIGH_AMOUNT.points;
    breakdown.amountPoints = SCORE_RULES.HIGH_AMOUNT.points;
  }

  // Rule 2 & 3: Hours since authorization
  const hoursOpen = getHoursOpen(payment.authorizedAt);
  breakdown.hoursOpen = Math.round(hoursOpen * 10) / 10;

  if (hoursOpen > SCORE_RULES.OVER_120_HOURS.threshold) {
    // Both 72h and 120h rules apply (stacking)
    score += SCORE_RULES.OVER_72_HOURS.points + SCORE_RULES.OVER_120_HOURS.points;
    breakdown.hoursOpenPoints = SCORE_RULES.OVER_72_HOURS.points + SCORE_RULES.OVER_120_HOURS.points;
  } else if (hoursOpen > SCORE_RULES.OVER_72_HOURS.threshold) {
    score += SCORE_RULES.OVER_72_HOURS.points;
    breakdown.hoursOpenPoints = SCORE_RULES.OVER_72_HOURS.points;
  }

  // Rule 4: Customer has many abandoned payments
  if (customerAbandonedCount > SCORE_RULES.HIGH_ABANDON_COUNT.threshold) {
    score += SCORE_RULES.HIGH_ABANDON_COUNT.points;
    breakdown.abandonedCountPoints = SCORE_RULES.HIGH_ABANDON_COUNT.points;
  }

  const level = getRiskLevel(score);

  return { score, level, breakdown };
};

module.exports = { calculateRisk, getRiskLevel, getHoursOpen, SCORE_RULES, RISK_THRESHOLDS };
