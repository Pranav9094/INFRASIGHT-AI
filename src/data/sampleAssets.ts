export type RiskBand = 'Low' | 'Medium' | 'High';

export interface SampleAsset {
  id: string;
  name: string;
  type: 'Road' | 'Drainage';
  zone: string;
  score: number;
  confidence: number;
}

export const SAMPLE_ASSETS: SampleAsset[] = [
  { id: 'RD-004', name: 'Campus loop · Segment 04', type: 'Road', zone: 'North zone', score: 78, confidence: 62 },
  { id: 'DR-012', name: 'North drain · Reach 12', type: 'Drainage', zone: 'Zone B', score: 73, confidence: 58 },
  { id: 'RD-009', name: 'East access road · Segment 09', type: 'Road', zone: 'East zone', score: 64, confidence: 71 },
  { id: 'DR-006', name: 'West outfall · Reach 06', type: 'Drainage', zone: 'West zone', score: 54, confidence: 49 },
  { id: 'RD-002', name: 'South service lane · Segment 02', type: 'Road', zone: 'South zone', score: 34, confidence: 36 },
];

export function getRiskBand(score: number): RiskBand {
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    throw new RangeError('Risk score must be a number from 0 to 100.');
  }

  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
}
