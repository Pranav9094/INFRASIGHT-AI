import { describe, expect, it } from 'vitest';
import {
  calculateRiskScore,
  DEFAULT_RISK_WEIGHTS,
  type RiskInputs,
} from './risk';

const referenceDate = new Date('2026-12-17T00:00:00.000Z');

const completeInputs: RiskInputs = {
  conditionScore: 100,
  openIssueCount: 0,
  drainageExposure: 0,
  trafficImportance: 0,
  assetAgeYears: 0,
  repeatRepairCount: 0,
  observedAt: '2026-12-17T00:00:00.000Z',
};

describe('calculateRiskScore', () => {
  it('scores complete, low-risk input at the bottom of the range', () => {
    const result = calculateRiskScore(completeInputs, referenceDate);
    expect(result.score).toBe(0);
    expect(result.band).toBe('Low');
    expect(result.confidence).toBe(100);
  });

  it('applies the approved weighted risk factors and thresholds', () => {
    const result = calculateRiskScore({
      conditionScore: 0,
      openIssueCount: 5,
      drainageExposure: 100,
      trafficImportance: 100,
      assetAgeYears: 50,
      repeatRepairCount: 5,
      observedAt: '2026-12-17T00:00:00.000Z',
    }, referenceDate);
    expect(result.score).toBe(100);
    expect(result.band).toBe('High');
    expect(result.factors.reduce((sum, factor) => sum + factor.weight, 0)).toBe(100);
  });

  it.each([
    ['condition', { ...completeInputs, conditionScore: 0 }, 35],
    ['open issues', { ...completeInputs, openIssueCount: 5 }, 20],
    ['drainage exposure', { ...completeInputs, drainageExposure: 100 }, 20],
    ['traffic importance', { ...completeInputs, trafficImportance: 100 }, 15],
    ['asset age', { ...completeInputs, assetAgeYears: 50 }, 6],
    ['repeat repairs', { ...completeInputs, repeatRepairCount: 5 }, 4],
  ] as const)('applies the configured %s weight', (_factor, inputs, expectedScore) => {
    expect(calculateRiskScore(inputs, referenceDate).score).toBe(expectedScore);
  });

  it('accepts a validated organization-specific weight profile', () => {
    const weights = { ...DEFAULT_RISK_WEIGHTS, condition: 100, open_issues: 0, drainage_exposure: 0, traffic_importance: 0, asset_age: 0, repeat_repairs: 0 };
    expect(calculateRiskScore({
      ...completeInputs,
      conditionScore: 0,
    }, referenceDate, weights).score).toBe(100);
    expect(() => calculateRiskScore(completeInputs, referenceDate, {
      ...weights,
      condition: 99,
    })).toThrow(RangeError);
  });

  it('uses a neutral risk value for missing factors and reduces confidence', () => {
    const result = calculateRiskScore({
      ...completeInputs,
      drainageExposure: null,
      assetAgeYears: null,
      repeatRepairCount: null,
    }, referenceDate);
    expect(result.factors.filter((factor) => !factor.available)).toHaveLength(3);
    expect(result.factors.filter((factor) => !factor.available).every((factor) => factor.value === 50)).toBe(true);
    expect(result.score).toBe(15);
    expect(result.confidence).toBe(70);
  });

  it('reduces confidence for stale data without changing the configured score', () => {
    const current = calculateRiskScore(completeInputs, referenceDate);
    const stale = calculateRiskScore({
      ...completeInputs,
      conditionScore: 40,
      observedAt: '2026-01-01T00:00:00.000Z',
    }, referenceDate);
    expect(stale.confidence).toBeLessThan(current.confidence);
    expect(stale.freshnessLabel).toBe('Stale · >90 days');
  });

  it('rejects invalid factor inputs and future observations', () => {
    expect(() => calculateRiskScore({ ...completeInputs, conditionScore: 101 }, referenceDate)).toThrow(RangeError);
    expect(() => calculateRiskScore({ ...completeInputs, openIssueCount: -1 }, referenceDate)).toThrow(RangeError);
    expect(() => calculateRiskScore({
      ...completeInputs,
      observedAt: '2027-01-01T00:00:00.000Z',
    }, referenceDate)).toThrow(RangeError);
  });
});
