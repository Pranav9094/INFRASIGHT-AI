import { describe, expect, it } from 'vitest';
import { assets, getRiskFactors } from '../data/assets';
import { calculateBridgeRisk } from './bridgeRisk';

describe('calculateBridgeRisk', () => {
  it.each([
    ['Atal Setu normal', 'atal-setu', 'normalRisk', 28, 'Low'],
    ['Atal Setu bearing finding', 'atal-setu', 'scenarioRisk', 50, 'Medium'],
    ['Sudarshan Setu normal', 'sudarshan-setu', 'normalRisk', 25, 'Low'],
    ['Sudarshan Setu anchorage finding', 'sudarshan-setu', 'scenarioRisk', 50, 'Medium'],
    ['Corridor Road 04 normal', 'demo-road-nh48', 'normalRisk', 48, 'Medium'],
    ['Corridor Road 04 pothole finding', 'demo-road-nh48', 'scenarioRisk', 70, 'High'],
    ['Ring Connector 09 normal', 'demo-road-ring', 'normalRisk', 24, 'Low'],
    ['North Drain 12 normal', 'demo-drain-north', 'normalRisk', 61, 'Medium'],
    ['North Drain 12 blockage finding', 'demo-drain-north', 'scenarioRisk', 74, 'High'],
    ['West Outfall 06 normal', 'demo-drain-west', 'normalRisk', 30, 'Low'],
  ] as const)('scores %s as specified', (_name, assetId, profileName, score, band) => {
    const asset = assets.find((item) => item.id === assetId);
    if (!asset) throw new Error(`Missing asset fixture ${assetId}`);
    const result = calculateBridgeRisk(getRiskFactors(asset[profileName], asset.type));
    expect(result.score).toBe(score);
    expect(result.band).toBe(band);
    expect(result.factors.reduce((sum, factor) => sum + factor.weight, 0)).toBe(100);
  });

  it('includes 2 bridges, 2 DEMO roads, and 2 DEMO drains', () => {
    expect(assets.filter((item) => item.type === 'bridge' && !item.isDemoAsset)).toHaveLength(2);
    expect(assets.filter((item) => item.type === 'road' && item.isDemoAsset)).toHaveLength(2);
    expect(assets.filter((item) => item.type === 'drainage' && item.isDemoAsset)).toHaveLength(2);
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
