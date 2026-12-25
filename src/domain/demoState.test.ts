import { describe, expect, it } from 'vitest';
import {
  appendClosedWorkToHistory,
  createInitialDemoState,
  isDemoState,
} from './demoState';
import type { FieldWorkOrder } from './fieldWorkflow';

const sampleClosedOrder: FieldWorkOrder = {
  id: 'WO-TEST-99',
  assetId: 'demo-road-nh48',
  partId: 'pavement',
  partName: 'Pavement surface',
  summary: 'Sample pothole patching · outer lane',
  severity: 'Moderate',
  priority: 'Standard',
  status: 'closed',
  assignedTo: 'Field Officer A',
  dueDate: '2027-01-18',
  scenario: false,
  beforePhoto: null,
  afterPhoto: null,
  sendBackNote: null,
  createdAt: '2026-12-20T00:00:00.000Z',
  events: [],
};

describe('maintenance history state', () => {
  it('seeds DEMO maintenance history records across assets', () => {
    const state = createInitialDemoState();
    expect(isDemoState(state)).toBe(true);
    expect(state.maintenanceHistory.length).toBeGreaterThanOrEqual(4);
    expect(state.maintenanceHistory.every((record) => record.source === 'Demo data')).toBe(true);
  });

  it('adds a closed work order to maintenance history without duplicates', () => {
    const state = createInitialDemoState();
    const initialCount = state.maintenanceHistory.length;

    const once = appendClosedWorkToHistory(
      state.maintenanceHistory,
      sampleClosedOrder,
      '2026-12-25T10:00:00.000Z',
      'Patched and verified.',
    );
    expect(once).toHaveLength(initialCount + 1);
    expect(once[0]).toMatchObject({
      id: 'MH-WO-TEST-99',
      assetId: 'demo-road-nh48',
      date: '2026-12-25',
      status: 'Closed',
      cost: null,
      workOrderId: 'WO-TEST-99',
    });

    const twice = appendClosedWorkToHistory(
      once,
      sampleClosedOrder,
      '2026-12-25T10:05:00.000Z',
      'Duplicate close attempt.',
    );
    expect(twice).toHaveLength(initialCount + 1);
  });

  it('rejects old bridge-only or corrupted saved state cleanly', () => {
    expect(isDemoState({ bridges: {}, estimates: {} })).toBe(false);
    expect(isDemoState({ assets: {}, estimates: {}, maintenanceHistory: [] })).toBe(false);
    expect(isDemoState(null)).toBe(false);
  });
});
