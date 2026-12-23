import { describe, expect, it } from 'vitest';
import { bridges, getRiskFactors } from '../data/bridges';
import { calculateBridgeRisk } from './bridgeRisk';

describe('calculateBridgeRisk', () => {
  it.each([
    ['Atal Setu normal', 'atal-setu', 'normalRisk', 28, 'Low'],
    ['Atal Setu bearing finding', 'atal-setu', 'scenarioRisk', 50, 'Medium'],
    ['Sudarshan Setu normal', 'sudarshan-setu', 'normalRisk', 25, 'Low'],
    ['Sudarshan Setu anchorage finding', 'sudarshan-setu', 'scenarioRisk', 50, 'Medium'],
  ] as const)('scores %s as specified', (_name, bridgeId, profileName, score, band) => {
    const bridge = bridges.find((item) => item.id === bridgeId);
    if (!bridge) throw new Error(`Missing bridge fixture ${bridgeId}`);
    const result = calculateBridgeRisk(getRiskFactors(bridge[profileName]));
    expect(result.score).toBe(score);
    expect(result.band).toBe(band);
    expect(result.factors.reduce((sum, factor) => sum + factor.weight, 0)).toBe(100);
  });

  it.each([
    [39, 'Low'],
    [40, 'Medium'],
    [69, 'Medium'],
    [70, 'High'],
  ] as const)('uses the stated score bands at %s', (risk, band) => {
    expect(calculateBridgeRisk([{ label: 'test', weight: 100, risk, reason: '' }]).band).toBe(band);
  });

  it('rejects invalid risks and weights that do not total 100', () => {
    expect(() => calculateBridgeRisk([
      { label: 'test', weight: 90, risk: 50, reason: '' },
    ])).toThrow(RangeError);
    expect(() => calculateBridgeRisk([
      { label: 'test', weight: 100, risk: 101, reason: '' },
    ])).toThrow(RangeError);
  });
});
