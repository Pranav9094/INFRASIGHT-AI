import { describe, expect, it } from 'vitest';
import {
  decideRecommendation,
  transitionWorkOrder,
  validateImageEvidence,
  WorkflowError,
  type WorkOrderRecord,
} from './workflow';

const initialOrder: WorkOrderRecord = {
  id: 'WO-SAMPLE-01',
  issueId: 'ISS-SAMPLE-01',
  recommendationId: 'REC-SAMPLE-01',
  assetId: 'RD-004',
  status: 'approved',
  assignedTo: null,
  description: 'Sample surface repair',
  afterPhotoName: null,
  afterPhoto: null,
  events: [],
};

const samplePhoto = { name: 'after.jpg', type: 'image/jpeg', size: 2048 };

describe('recommendation decisions', () => {
  it('requires an engineer and a comment', () => {
    expect(() => decideRecommendation('pending', 'approve', 'field_staff', 'Proceed')).toThrow(WorkflowError);
    expect(() => decideRecommendation('pending', 'approve', 'admin', 'Proceed')).toThrow(WorkflowError);
    expect(() => decideRecommendation('pending', 'approve', 'engineer', '  ')).toThrow(WorkflowError);
    expect(decideRecommendation('pending', 'approve', 'engineer', 'Proceed')).toBe('approved');
    expect(decideRecommendation('pending', 'reject', 'engineer', 'Insufficient evidence')).toBe('rejected');
  });

  it('does not allow a second decision', () => {
    expect(() => decideRecommendation('approved', 'reject', 'engineer', 'Change')).toThrow(WorkflowError);
  });
});

describe('image evidence validation', () => {
  it('accepts supported images up to 10 MB and rejects invalid types or sizes', () => {
    expect(validateImageEvidence({ name: 'photo.webp', type: 'image/webp', size: 10 * 1024 * 1024 })).toBeNull();
    expect(validateImageEvidence({ name: 'document.pdf', type: 'application/pdf', size: 100 })).toMatch(/JPEG, PNG or WebP/);
    expect(validateImageEvidence({ name: 'large.jpg', type: 'image/jpeg', size: 10 * 1024 * 1024 + 1 })).toMatch(/10 MB/);
    expect(validateImageEvidence(null)).toMatch(/Choose an image/);
  });
});

describe('work-order transitions', () => {
  it('allows the assigned field staff and engineer to complete the proof-backed sequence', () => {
    const assigned = transitionWorkOrder(
      initialOrder,
      { type: 'assign', assignedTo: 'Sample Field Staff', at: '2026-12-17T09:00:00Z' },
      'engineer',
      'Sample Engineer',
    );
    const started = transitionWorkOrder(
      assigned,
      { type: 'start', at: '2026-12-17T09:10:00Z' },
      'field_staff',
      'Sample Field Staff',
    );
    const proofSubmitted = transitionWorkOrder(
      started,
      { type: 'submit-proof', photo: samplePhoto, comment: 'Surface repair completed.' },
      'field_staff',
      'Sample Field Staff',
    );
    const closed = transitionWorkOrder(
      proofSubmitted,
      { type: 'verify', comment: 'After photo reviewed; work accepted.' },
      'engineer',
      'Sample Engineer',
    );

    expect(closed.status).toBe('closed');
    expect(closed.afterPhotoName).toBe('after.jpg');
    expect(closed.events.map((event) => event.status)).toEqual([
      'assigned',
      'in_progress',
      'proof_submitted',
      'closed',
    ]);
  });

  it('blocks unauthorized roles and unassigned field staff', () => {
    expect(() => transitionWorkOrder(
      initialOrder,
      { type: 'assign', assignedTo: 'Sample Field Staff' },
      'field_staff',
      'Sample Field Staff',
    )).toThrow(WorkflowError);

    const assigned = transitionWorkOrder(
      initialOrder,
      { type: 'assign', assignedTo: 'Other Field Staff' },
      'engineer',
      'Sample Engineer',
    );
    expect(() => transitionWorkOrder(
      assigned,
      { type: 'start' },
      'field_staff',
      'Sample Field Staff',
    )).toThrow(/assigned to another/);
  });

  it('requires a valid after photo and verification note before closure', () => {
    const assigned = transitionWorkOrder(
      initialOrder,
      { type: 'assign', assignedTo: 'Sample Field Staff' },
      'engineer',
      'Sample Engineer',
    );
    const started = transitionWorkOrder(
      assigned,
      { type: 'start' },
      'field_staff',
      'Sample Field Staff',
    );
    expect(() => transitionWorkOrder(
      started,
      { type: 'submit-proof', photo: { ...samplePhoto, type: 'application/pdf' }, comment: 'Done' },
      'field_staff',
      'Sample Field Staff',
    )).toThrow(/JPEG, PNG or WebP/);

    const proofSubmitted = transitionWorkOrder(
      started,
      { type: 'submit-proof', photo: samplePhoto, comment: 'Done' },
      'field_staff',
      'Sample Field Staff',
    );
    expect(() => transitionWorkOrder(
      proofSubmitted,
      { type: 'verify', comment: '  ' },
      'engineer',
      'Sample Engineer',
    )).toThrow(/verification comment/);
    expect(() => transitionWorkOrder(
      proofSubmitted,
      { type: 'verify', comment: 'Verified' },
      'field_staff',
      'Sample Field Staff',
    )).toThrow(/Only an engineer/);

    expect(() => transitionWorkOrder(
      { ...proofSubmitted, afterPhotoName: null },
      { type: 'verify', comment: 'Verified' },
      'engineer',
      'Sample Engineer',
    )).toThrow(/after photo/);
  });

  it('does not allow admins to assign or verify work orders', () => {
    expect(() => transitionWorkOrder(
      initialOrder,
      { type: 'assign', assignedTo: 'Sample Field Staff' },
      'admin',
      'Sample Admin',
    )).toThrow(WorkflowError);
  });
});
