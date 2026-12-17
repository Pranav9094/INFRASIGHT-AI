import { describe, expect, it } from 'vitest';
import { getRiskBand } from './sampleAssets';

describe('getRiskBand', () => {
  it.each([
    [0, 'Low'],
    [39, 'Low'],
    [40, 'Medium'],
    [69, 'Medium'],
    [70, 'High'],
    [100, 'High'],
  ] as const)('maps score %i to %s', (score, expected) => {
    expect(getRiskBand(score)).toBe(expected);
  });

  it.each([-1, 101, Number.NaN, Number.POSITIVE_INFINITY])('rejects invalid score %s', (score) => {
    expect(() => getRiskBand(score)).toThrow(RangeError);
  });
});
