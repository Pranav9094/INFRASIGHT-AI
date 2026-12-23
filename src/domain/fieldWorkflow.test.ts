import { describe, expect, it } from 'vitest';
import {
  canPerformFieldAction,
  FieldWorkflowError,
  transitionFieldWork,
  type FieldWorkOrder,
} from './fieldWorkflow';

const reportedOrder: FieldWorkOrder = {
  id: 'WO-DEMO-1',
  bridgeId: 'atal-setu',
  partId: 'bearings',
  partName: 'Bearings',
  summary: 'Demo bearing movement follow-up.',
  severity: 'Moderate',
  priority: 'Standard',
  status: 'reported',
  assignedTo: null,
  dueDate: '2027-01-15',
  scenario: true,
  beforePhoto: null,
  afterPhoto: null,
  sendBackNote: null,
  createdAt: '2026-12-23T00:00:00.000Z',
  events: [],
};

const photo = {
  name: 'after.jpg',
  type: 'image/jpeg' as const,
  size: 1024,
  dataUrl: 'data:image/jpeg;base64,abc',
};

function completeToProof() {
  const assigned = transitionFieldWork(
    reportedOrder,
    { type: 'assign', assignedTo: 'Field Officer A' },
    'engineer',
    'Engineer',
  );
  const started = transitionFieldWork(assigned, { type: 'start' }, 'field_officer', 'Field Officer A');
  return transitionFieldWork(
    started,
    { type: 'submit-proof', photo, comment: 'Demo work completed.' },
    'field_officer',
    'Field Officer A',
  );
}

describe('field-work permissions', () => {
  it('only lets the engineer assign reported work and manager set priority', () => {
    expect(canPerformFieldAction(reportedOrder, 'engineer', 'assign')).toBe(true);
    expect(canPerformFieldAction(reportedOrder, 'field_officer', 'assign')).toBe(false);
    expect(canPerformFieldAction(reportedOrder, 'manager', 'set-priority')).toBe(true);
    expect(canPerformFieldAction(reportedOrder, 'engineer', 'set-priority')).toBe(false);
  });

  it('only lets the assigned field officer start and submit proof', () => {
    const assigned = transitionFieldWork(
      reportedOrder,
      { type: 'assign', assignedTo: 'Field Officer A' },
      'engineer',
      'Engineer',
    );
    expect(canPerformFieldAction(assigned, 'field_officer', 'start', 'Field Officer A')).toBe(true);
    expect(canPerformFieldAction(assigned, 'field_officer', 'start', 'Field Officer B')).toBe(false);
  });

  it('requires photo-backed proof, engineer verification, then manager close-out', () => {
    const proofSubmitted = completeToProof();
    expect(proofSubmitted.status).toBe('proof_submitted');
    expect(canPerformFieldAction(proofSubmitted, 'engineer', 'verify')).toBe(true);
    expect(canPerformFieldAction(proofSubmitted, 'manager', 'close')).toBe(false);

    const verified = transitionFieldWork(
      proofSubmitted,
      { type: 'verify', comment: 'Demo evidence reviewed.' },
      'engineer',
      'Engineer',
    );
    const closed = transitionFieldWork(
      verified,
      { type: 'close', comment: 'Demo close-out.' },
      'manager',
      'Manager',
    );
    expect(closed.status).toBe('closed');
    expect(closed.afterPhoto?.name).toBe('after.jpg');
    expect(closed.events.map((event) => event.status)).toEqual([
      'assigned',
      'in_progress',
      'proof_submitted',
      'verified',
      'closed',
    ]);
  });

  it('requires a return reason and sends proof back to in-progress', () => {
    const proofSubmitted = completeToProof();
    expect(() => transitionFieldWork(
      proofSubmitted,
      { type: 'send-back', comment: ' ' },
      'engineer',
      'Engineer',
    )).toThrow(FieldWorkflowError);

    const returned = transitionFieldWork(
      proofSubmitted,
      { type: 'send-back', comment: 'Retake the close-up.' },
      'engineer',
      'Engineer',
    );
    expect(returned.status).toBe('in_progress');
    expect(returned.sendBackNote).toBe('Retake the close-up.');
  });
});
