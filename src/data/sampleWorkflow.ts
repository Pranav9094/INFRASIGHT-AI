import type {
  RecommendationStatus,
  WorkOrderRecord,
  WorkflowRole,
} from '../domain/workflow';

export type IssueType =
  | 'pothole'
  | 'surface_damage'
  | 'blocked_drain'
  | 'waterlogging'
  | 'other';

export type IssueStatus = 'new' | 'under_review' | 'linked' | 'closed';

export interface IssueRecord {
  id: string;
  assetId: string;
  type: IssueType;
  locationNote: string;
  description: string;
  photoName: string;
  status: IssueStatus;
  riskScore: number;
  reportedBy: string;
  reportedAt: string;
}

export interface RecommendationRecord {
  id: string;
  issueId: string;
  assetId: string;
  status: RecommendationStatus;
  suggestedAction: string;
  reasons: string[];
  decisionComment: string | null;
  decidedBy: string | null;
  createdAt: string;
}

export const SAMPLE_ISSUES: IssueRecord[] = [
  {
    id: 'ISS-SAMPLE-105',
    assetId: 'DR-012',
    type: 'blocked_drain',
    locationNote: 'Near the north gate culvert',
    description: 'Sample report: debris is restricting water flow.',
    photoName: 'sample-drain-report.webp',
    status: 'under_review',
    riskScore: 83,
    reportedBy: 'Sample Field Staff',
    reportedAt: '2026-12-17T08:40:00.000Z',
  },
  {
    id: 'ISS-SAMPLE-104',
    assetId: 'RD-004',
    type: 'surface_damage',
    locationNote: 'Campus loop, eastern bend',
    description: 'Sample report: surface damage is visible across one lane.',
    photoName: 'sample-road-report.jpg',
    status: 'linked',
    riskScore: 74,
    reportedBy: 'Sample Field Staff',
    reportedAt: '2026-12-16T12:15:00.000Z',
  },
  {
    id: 'ISS-SAMPLE-103',
    assetId: 'RD-009',
    type: 'pothole',
    locationNote: 'East access road, beside the loading bay',
    description: 'Sample report: pothole requires inspection.',
    photoName: 'sample-pothole-report.png',
    status: 'linked',
    riskScore: 43,
    reportedBy: 'Sample Engineer',
    reportedAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: 'ISS-SAMPLE-102',
    assetId: 'DR-006',
    type: 'waterlogging',
    locationNote: 'West outfall approach',
    description: 'Sample report: water is collecting beside the outfall.',
    photoName: 'sample-outfall-report.jpg',
    status: 'linked',
    riskScore: 46,
    reportedBy: 'Sample Field Staff',
    reportedAt: '2026-12-08T10:30:00.000Z',
  },
  {
    id: 'ISS-SAMPLE-101',
    assetId: 'RD-002',
    type: 'surface_damage',
    locationNote: 'South service lane, near the loading entrance',
    description: 'Sample report: pavement wear needs a follow-up check.',
    photoName: 'sample-lane-report.webp',
    status: 'linked',
    riskScore: 25,
    reportedBy: 'Sample Field Staff',
    reportedAt: '2026-12-02T11:00:00.000Z',
  },
  {
    id: 'ISS-SAMPLE-100',
    assetId: 'RD-004',
    type: 'pothole',
    locationNote: 'Campus loop, western bend',
    description: 'Sample report: a small surface defect was repaired.',
    photoName: 'sample-closed-issue.png',
    status: 'closed',
    riskScore: 74,
    reportedBy: 'Sample Engineer',
    reportedAt: '2026-11-28T09:00:00.000Z',
  },
];

export const SAMPLE_RECOMMENDATIONS: RecommendationRecord[] = [
  {
    id: 'REC-SAMPLE-205',
    issueId: 'ISS-SAMPLE-105',
    assetId: 'DR-012',
    status: 'pending',
    suggestedAction: 'Inspect the north drain reach and remove the obstruction; record a follow-up flow check.',
    reasons: [
      'High rule-based risk score: 83/100.',
      'Open-issue and drainage-exposure factors materially contribute to the score.',
      'Confirm site conditions before authorizing work.',
    ],
    decisionComment: null,
    decidedBy: null,
    createdAt: '2026-12-17T08:45:00.000Z',
  },
  {
    id: 'REC-SAMPLE-204',
    issueId: 'ISS-SAMPLE-104',
    assetId: 'RD-004',
    status: 'approved',
    suggestedAction: 'Inspect the damaged road segment and patch the affected surface after confirming limits.',
    reasons: [
      'High rule-based risk score: 74/100.',
      'Condition and open-issue factors contribute most to the current score.',
      'Review the sample inspection date and confirm the repair scope.',
    ],
    decisionComment: 'Sample engineer approval.',
    decidedBy: 'Sample Engineer',
    createdAt: '2026-12-16T12:20:00.000Z',
  },
  {
    id: 'REC-SAMPLE-203',
    issueId: 'ISS-SAMPLE-103',
    assetId: 'RD-009',
    status: 'approved',
    suggestedAction: 'Patch the reported pothole and inspect adjacent pavement.',
    reasons: [
      'Medium rule-based risk score: 43/100.',
      'The reported issue requires an on-site condition check.',
    ],
    decisionComment: 'Sample engineer approval.',
    decidedBy: 'Sample Engineer',
    createdAt: '2026-12-10T09:10:00.000Z',
  },
  {
    id: 'REC-SAMPLE-202',
    issueId: 'ISS-SAMPLE-102',
    assetId: 'DR-006',
    status: 'approved',
    suggestedAction: 'Inspect the outfall approach and clear any obstruction before checking flow.',
    reasons: ['Medium rule-based risk score: 46/100.', 'Confirm whether water is pooling after rainfall.'],
    decisionComment: 'Sample engineer approval.',
    decidedBy: 'Sample Engineer',
    createdAt: '2026-12-08T10:40:00.000Z',
  },
  {
    id: 'REC-SAMPLE-201',
    issueId: 'ISS-SAMPLE-101',
    assetId: 'RD-002',
    status: 'approved',
    suggestedAction: 'Inspect the lane surface and document any repair limits.',
    reasons: ['Low rule-based risk score with reduced confidence due to missing factors.', 'Confirm current conditions on site.'],
    decisionComment: 'Sample engineer approval.',
    decidedBy: 'Sample Engineer',
    createdAt: '2026-12-02T11:10:00.000Z',
  },
  {
    id: 'REC-SAMPLE-200',
    issueId: 'ISS-SAMPLE-100',
    assetId: 'RD-004',
    status: 'approved',
    suggestedAction: 'Inspect the repaired surface and confirm the defect is resolved.',
    reasons: ['High rule-based risk score: 74/100.', 'Follow-up inspection recorded in sample history.'],
    decisionComment: 'Sample engineer approval.',
    decidedBy: 'Sample Engineer',
    createdAt: '2026-11-28T09:10:00.000Z',
  },
];

function sampleOrder(
  id: string,
  issueId: string,
  recommendationId: string,
  assetId: string,
  status: WorkOrderRecord['status'],
  assignedTo: string | null,
  afterPhotoName: string | null,
  note: string,
): WorkOrderRecord {
  const stages: WorkOrderRecord['status'][] = [
    'approved',
    'assigned',
    'in_progress',
    'proof_submitted',
    'closed',
  ];
  const stageIndex = stages.indexOf(status);
  return {
    id,
    issueId,
    recommendationId,
    assetId,
    status,
    assignedTo,
    afterPhotoName,
    afterPhoto: null,
    description: note,
    events: stages.slice(0, stageIndex + 1).map((eventStatus, index) => ({
      status: eventStatus,
      note: eventStatus === 'proof_submitted' && afterPhotoName
        ? `Sample after photo submitted: ${afterPhotoName}.`
        : `Sample event: ${eventStatus.replaceAll('_', ' ')}.`,
      actor: eventStatus === 'approved' || eventStatus === 'closed'
        ? 'Sample Engineer'
        : assignedTo ?? 'Sample Field Staff',
      createdAt: new Date(Date.parse('2026-12-17T08:00:00.000Z') + index * 3_600_000).toISOString(),
    })),
  };
}

export const SAMPLE_WORK_ORDERS: WorkOrderRecord[] = [
  sampleOrder('WO-SAMPLE-204', 'ISS-SAMPLE-104', 'REC-SAMPLE-204', 'RD-004', 'approved', null, null, 'Sample road repair order.'),
  sampleOrder('WO-SAMPLE-203', 'ISS-SAMPLE-103', 'REC-SAMPLE-203', 'RD-009', 'assigned', 'Sample Field Staff', null, 'Sample pothole repair order.'),
  sampleOrder('WO-SAMPLE-202', 'ISS-SAMPLE-102', 'REC-SAMPLE-202', 'DR-006', 'in_progress', 'Sample Field Staff', null, 'Sample outfall inspection order.'),
  sampleOrder('WO-SAMPLE-201', 'ISS-SAMPLE-101', 'REC-SAMPLE-201', 'RD-002', 'proof_submitted', 'Sample Field Staff', 'sample-after-proof.webp', 'Sample service lane repair order.'),
  sampleOrder('WO-SAMPLE-200', 'ISS-SAMPLE-100', 'REC-SAMPLE-200', 'RD-004', 'closed', 'Sample Field Staff', 'sample-verified-after.jpg', 'Sample completed work order.'),
];

export function toWorkflowRole(role: 'Admin' | 'Engineer' | 'Field staff'): WorkflowRole {
  if (role === 'Admin') return 'admin';
  if (role === 'Field staff') return 'field_staff';
  return 'engineer';
}
