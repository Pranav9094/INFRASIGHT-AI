export type RiskBand = 'Low' | 'Medium' | 'High';

export interface RiskInputs {
  conditionScore: number | null;
  openIssueCount: number | null;
  drainageExposure: number | null;
  trafficImportance: number | null;
  assetAgeYears: number | null;
  repeatRepairCount: number | null;
  observedAt: string | null;
}

export type RiskFactorId =
  | 'condition'
  | 'open_issues'
  | 'drainage_exposure'
  | 'traffic_importance'
  | 'asset_age'
  | 'repeat_repairs';

export type RiskWeights = Record<RiskFactorId, number>;

export const DEFAULT_RISK_WEIGHTS: RiskWeights = {
  condition: 35,
  open_issues: 20,
  drainage_exposure: 20,
  traffic_importance: 15,
  asset_age: 6,
  repeat_repairs: 4,
};

export interface RiskFactor {
  id: RiskFactorId;
  label: string;
  weight: number;
  value: number;
  contribution: number;
  available: boolean;
}

export interface RiskResult {
  score: number;
  band: RiskBand;
  confidence: number;
  confidenceLabel: 'Low confidence' | 'Medium confidence' | 'High confidence';
  factors: RiskFactor[];
  observedAt: string | null;
  freshnessLabel: 'Unknown' | 'Fresh · ≤30 days' | 'Recent · ≤90 days' | 'Stale · >90 days';
}

interface FactorDefinition {
  id: RiskFactorId;
  label: string;
  value: (inputs: RiskInputs) => number | null;
}

const FACTOR_DEFINITIONS: FactorDefinition[] = [
  {
    id: 'condition',
    label: 'Condition',
    value: (inputs) => inputs.conditionScore === null ? null : 100 - inputs.conditionScore,
  },
  {
    id: 'open_issues',
    label: 'Open issues and complaints',
    value: (inputs) => inputs.openIssueCount === null ? null : Math.min(inputs.openIssueCount * 20, 100),
  },
  {
    id: 'drainage_exposure',
    label: 'Rainfall and drainage exposure',
    value: (inputs) => inputs.drainageExposure,
  },
  {
    id: 'traffic_importance',
    label: 'Traffic importance',
    value: (inputs) => inputs.trafficImportance,
  },
  {
    id: 'asset_age',
    label: 'Asset age',
    value: (inputs) => inputs.assetAgeYears === null ? null : Math.min(inputs.assetAgeYears * 2, 100),
  },
  {
    id: 'repeat_repairs',
    label: 'Repeat repairs',
    value: (inputs) => inputs.repeatRepairCount === null ? null : Math.min(inputs.repeatRepairCount * 20, 100),
  },
];

function assertRange(name: string, value: number | null, min: number, max: number) {
  if (value === null) return;
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${name} must be between ${min} and ${max}.`);
  }
}

function assertCount(name: string, value: number | null) {
  if (value === null) return;
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative whole number.`);
  }
}

function getFreshness(
  observedAt: string | null,
  referenceDate: Date,
): { factor: number; label: RiskResult['freshnessLabel'] } {
  if (observedAt === null) return { factor: 25, label: 'Unknown' };

  const observedTime = Date.parse(observedAt);
  if (!Number.isFinite(observedTime) || observedTime > referenceDate.getTime()) {
    throw new RangeError('Observed date must be valid and cannot be in the future.');
  }

  const daysOld = Math.floor((referenceDate.getTime() - observedTime) / 86_400_000);
  if (daysOld <= 30) return { factor: 100, label: 'Fresh · ≤30 days' };
  if (daysOld <= 90) return { factor: 80, label: 'Recent · ≤90 days' };
  if (daysOld <= 180) return { factor: 60, label: 'Stale · >90 days' };
  return { factor: 35, label: 'Stale · >90 days' };
}

export function getRiskBand(score: number): RiskBand {
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    throw new RangeError('Risk score must be a number from 0 to 100.');
  }

  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
}

export function calculateRiskScore(
  inputs: RiskInputs,
  referenceDate = new Date(),
  weights: RiskWeights = DEFAULT_RISK_WEIGHTS,
): RiskResult {
  assertRange('Condition score', inputs.conditionScore, 0, 100);
  assertCount('Open issue count', inputs.openIssueCount);
  assertRange('Drainage exposure', inputs.drainageExposure, 0, 100);
  assertRange('Traffic importance', inputs.trafficImportance, 0, 100);
  assertRange('Asset age', inputs.assetAgeYears, 0, 100);
  assertCount('Repeat repair count', inputs.repeatRepairCount);
  if (!Number.isFinite(referenceDate.getTime())) {
    throw new RangeError('Reference date must be valid.');
  }
  const configuredWeights = FACTOR_DEFINITIONS.map(({ id }) => weights[id]);
  if (
    configuredWeights.some((weight) => !Number.isInteger(weight) || weight < 0 || weight > 100)
    || configuredWeights.reduce((sum, weight) => sum + weight, 0) !== 100
  ) {
    throw new RangeError('Risk weights must be whole numbers from 0 to 100 and sum to 100.');
  }

  let availableWeight = 0;
  const factors = FACTOR_DEFINITIONS.map(({ id, label, value }) => {
    const weight = weights[id];
    const rawValue = value(inputs);
    const available = rawValue !== null;
    const factorValue = rawValue ?? 50;
    if (available) availableWeight += weight;
    return {
      id,
      label,
      weight,
      value: factorValue,
      contribution: factorValue * weight / 100,
      available,
    };
  });

  const score = Math.round(factors.reduce((total, factor) => total + factor.contribution, 0));
  const freshness = getFreshness(inputs.observedAt, referenceDate);
  const confidence = Math.round(availableWeight * freshness.factor / 100);

  return {
    score,
    band: getRiskBand(score),
    confidence,
    confidenceLabel: confidence >= 75
      ? 'High confidence'
      : confidence >= 45
        ? 'Medium confidence'
        : 'Low confidence',
    factors,
    observedAt: inputs.observedAt,
    freshnessLabel: freshness.label,
  };
}
