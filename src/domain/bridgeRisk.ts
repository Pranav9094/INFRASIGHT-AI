export type BridgeRiskBand = 'Low' | 'Medium' | 'High';

export interface BridgeRiskInput {
  label: string;
  weight: number;
  risk: number;
  reason: string;
}

export interface BridgeRiskFactor extends BridgeRiskInput {
  points: number;
}

export interface BridgeRiskResult {
  score: number;
  band: BridgeRiskBand;
  factors: BridgeRiskFactor[];
}

export function calculateBridgeRisk(
  inputs: readonly BridgeRiskInput[],
): BridgeRiskResult {
  if (inputs.length === 0) {
    throw new RangeError('At least one bridge risk factor is required.');
  }

  const totalWeight = inputs.reduce((total, factor) => total + factor.weight, 0);
  if (
    inputs.some((factor) =>
      !Number.isFinite(factor.weight)
      || factor.weight < 0
      || factor.weight > 100
      || !Number.isFinite(factor.risk)
      || factor.risk < 0
      || factor.risk > 100
    )
    || Math.abs(totalWeight - 100) > 0.000001
  ) {
    throw new RangeError('Weights must total 100 and risks must be from 0 to 100.');
  }

  const factors = inputs.map((factor) => ({
    ...factor,
    points: factor.weight * factor.risk / 100,
  }));
  const score = Math.round(factors.reduce((total, factor) => total + factor.points, 0));

  return {
    score,
    band: score >= 70 ? 'High' : score >= 40 ? 'Medium' : 'Low',
    factors,
  };
}
