import { calculateRiskScore, type RiskInputs, type RiskResult } from '../domain/risk';

export { getRiskBand } from '../domain/risk';

export interface SampleAsset {
  id: string;
  name: string;
  type: 'Road' | 'Drainage';
  zone: string;
  status: 'Active' | 'Inspection due';
  coordinates: [number, number];
  riskInputs: RiskInputs;
  risk: RiskResult;
  score: number;
  confidence: number;
  sampleHistory: { date: string; event: string; detail: string }[];
  samplePhotos: string[];
}

const sampleAssets: Omit<SampleAsset, 'risk' | 'score' | 'confidence'>[] = [
  {
    id: 'RD-004',
    name: 'Campus loop · Segment 04',
    type: 'Road',
    zone: 'North zone',
    status: 'Inspection due',
    coordinates: [19.0784, 72.8768],
    riskInputs: {
      conditionScore: 24,
      openIssueCount: 4,
      drainageExposure: 70,
      trafficImportance: 85,
      assetAgeYears: 18,
      repeatRepairCount: 3,
      observedAt: '2026-12-04T00:00:00.000Z',
    },
    sampleHistory: [
      { date: '2026-12-04', event: 'Condition inspection', detail: 'Sample surface condition review' },
      { date: '2026-10-12', event: 'Issue reported', detail: 'Sample surface damage record' },
    ],
    samplePhotos: [],
  },
  {
    id: 'DR-012',
    name: 'North drain · Reach 12',
    type: 'Drainage',
    zone: 'Zone B',
    status: 'Inspection due',
    coordinates: [19.0802, 72.8811],
    riskInputs: {
      conditionScore: 20,
      openIssueCount: 4,
      drainageExposure: 100,
      trafficImportance: 80,
      assetAgeYears: 35,
      repeatRepairCount: 4,
      observedAt: '2026-11-30T00:00:00.000Z',
    },
    sampleHistory: [
      { date: '2026-11-30', event: 'Drainage inspection', detail: 'Sample flow and obstruction review' },
      { date: '2026-08-19', event: 'Maintenance completed', detail: 'Sample cleaning record' },
    ],
    samplePhotos: [],
  },
  {
    id: 'RD-009',
    name: 'East access road · Segment 09',
    type: 'Road',
    zone: 'East zone',
    status: 'Active',
    coordinates: [19.0721, 72.8837],
    riskInputs: {
      conditionScore: 55,
      openIssueCount: 2,
      drainageExposure: 30,
      trafficImportance: 65,
      assetAgeYears: 22,
      repeatRepairCount: 1,
      observedAt: '2026-11-25T00:00:00.000Z',
    },
    sampleHistory: [
      { date: '2026-11-25', event: 'Condition inspection', detail: 'Sample pavement review' },
    ],
    samplePhotos: [],
  },
  {
    id: 'DR-006',
    name: 'West outfall · Reach 06',
    type: 'Drainage',
    zone: 'West zone',
    status: 'Active',
    coordinates: [19.0748, 72.8709],
    riskInputs: {
      conditionScore: 60,
      openIssueCount: 1,
      drainageExposure: 95,
      trafficImportance: 45,
      assetAgeYears: 15,
      repeatRepairCount: 1,
      observedAt: '2026-10-25T00:00:00.000Z',
    },
    sampleHistory: [
      { date: '2026-10-25', event: 'Drainage inspection', detail: 'Sample outlet review' },
    ],
    samplePhotos: [],
  },
  {
    id: 'RD-002',
    name: 'South service lane · Segment 02',
    type: 'Road',
    zone: 'South zone',
    status: 'Inspection due',
    coordinates: [19.0679, 72.8782],
    riskInputs: {
      conditionScore: 85,
      openIssueCount: 0,
      drainageExposure: null,
      trafficImportance: 20,
      assetAgeYears: null,
      repeatRepairCount: null,
      observedAt: '2026-03-01T00:00:00.000Z',
    },
    sampleHistory: [
      { date: '2026-03-01', event: 'Condition inspection', detail: 'Sample record; several factors are missing' },
    ],
    samplePhotos: [],
  },
];

const sampleReferenceDate = new Date('2026-12-17T00:00:00.000Z');

export const SAMPLE_ASSETS: SampleAsset[] = sampleAssets.map((asset) => {
  const risk = calculateRiskScore(asset.riskInputs, sampleReferenceDate);
  return { ...asset, risk, score: risk.score, confidence: risk.confidence };
});
