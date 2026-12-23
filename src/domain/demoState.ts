import { bridges, type BridgeId } from '../data/bridges';
import type {
  FieldRole,
  FieldWorkEvent,
  FieldWorkOrder,
  WorkOrderStatus,
  WorkPriority,
  WorkSeverity,
  StoredPhoto,
} from './fieldWorkflow';

export const DEMO_STATE_KEY = 'infrasight.bridge-demo.v2';

export interface DemoRecord {
  id: string;
  bridgeId: BridgeId;
  source: 'Public reference' | 'Demo data';
  category: 'Milestone' | 'Inspection' | 'Maintenance' | 'Workflow' | 'Simulation';
  title: string;
  detail: string;
  occurredAt: string;
  actor: string;
  role: FieldRole | 'simulation' | 'public';
  workOrderId?: string;
}

export interface EstimateLine {
  id: string;
  label: string;
  unit: string;
  quantity: number;
  rate: number;
  rateType: 'assumption' | 'user';
}

export interface BridgeDemoState {
  scenario: 'idle' | 'active' | 'verified';
  scenarioOrderId: string | null;
  workOrders: FieldWorkOrder[];
  records: DemoRecord[];
}

export interface DemoState {
  bridges: Record<BridgeId, BridgeDemoState>;
  estimates: Record<BridgeId, EstimateLine[]>;
}

const initialEstimateLines: EstimateLine[] = [
  { id: 'rebound', label: 'Rebound hammer', unit: 'locations', quantity: 0, rate: 750, rateType: 'assumption' },
  { id: 'upv', label: 'UPV', unit: 'locations', quantity: 0, rate: 2250, rateType: 'assumption' },
  { id: 'ndt-agency', label: 'Other NDT agency tests', unit: 'visits', quantity: 0, rate: 0, rateType: 'user' },
  { id: 'sensors', label: 'Sensors', unit: 'units', quantity: 0, rate: 0, rateType: 'user' },
  { id: 'cameras', label: 'Cameras', unit: 'units', quantity: 0, rate: 0, rateType: 'user' },
  { id: 'field-staff', label: 'Field staff', unit: 'days', quantity: 0, rate: 0, rateType: 'user' },
  { id: 'software', label: 'Software', unit: 'months', quantity: 0, rate: 0, rateType: 'user' },
  { id: 'service', label: 'Service charge', unit: 'project', quantity: 0, rate: 0, rateType: 'user' },
];

function createSeedOrder(
  bridgeId: BridgeId,
  id: string,
  partId: string,
  partName: string,
  summary: string,
  status: WorkOrderStatus,
  assignedTo: string | null,
  dueDate: string,
  at: string,
): FieldWorkOrder {
  const event: FieldWorkEvent = {
    status,
    action: status === 'assigned' ? 'assign' : 'report',
    note: 'Planned in the demo workspace; this is not an actual inspection record.',
    actor: 'Manager',
    role: 'manager',
    createdAt: at,
  };
  return {
    id,
    bridgeId,
    partId,
    partName,
    summary,
    severity: 'Routine',
    priority: 'Standard',
    status,
    assignedTo,
    dueDate,
    scenario: false,
    beforePhoto: null,
    afterPhoto: null,
    sendBackNote: null,
    createdAt: at,
    events: [event],
  };
}

function createEstimateLines(): EstimateLine[] {
  return initialEstimateLines.map((line) => ({ ...line }));
}

export function createInitialDemoState(now = new Date()): DemoState {
  const createdAt = now.toISOString();
  const atalOrder = createSeedOrder(
    'atal-setu',
    'WO-DEMO-ATAL-01',
    'joints',
    'Expansion joints',
    'Routine visual inspection · eastern approach',
    'reported',
    null,
    '2027-01-12',
    createdAt,
  );
  const sudarshanOrder = createSeedOrder(
    'sudarshan-setu',
    'WO-DEMO-SUD-01',
    'anchorages',
    'Cable anchorages',
    'Pre-monsoon anchorage inspection plan',
    'assigned',
    'Field Officer A',
    '2027-02-25',
    createdAt,
  );

  const states: Record<BridgeId, BridgeDemoState> = {
    'atal-setu': { scenario: 'idle', scenarioOrderId: null, workOrders: [], records: [] },
    'sudarshan-setu': { scenario: 'idle', scenarioOrderId: null, workOrders: [], records: [] },
  };

  states['atal-setu'].workOrders = [atalOrder];
  states['sudarshan-setu'].workOrders = [sudarshanOrder];

  for (const [bridgeId, order] of [
    ['atal-setu', atalOrder],
    ['sudarshan-setu', sudarshanOrder],
  ] as const) {
    const record: DemoRecord = {
      id: `${order.id}-record`,
      bridgeId,
      source: 'Demo data',
      category: 'Maintenance',
      title: order.summary,
      detail: 'Planned demonstration task; not an actual inspection finding.',
      occurredAt: createdAt,
      actor: 'Manager',
      role: 'manager',
      workOrderId: order.id,
    };
    states[bridgeId].records = [record];
  }

  return {
    bridges: states,
    estimates: {
      'atal-setu': createEstimateLines(),
      'sudarshan-setu': createEstimateLines(),
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isPhoto(value: unknown): value is StoredPhoto | null {
  if (value === null) return true;
  if (!isRecord(value)) return false;
  return typeof value.name === 'string'
    && ['image/jpeg', 'image/png', 'image/webp'].includes(String(value.type))
    && typeof value.size === 'number'
    && Number.isFinite(value.size)
    && typeof value.dataUrl === 'string'
    && value.dataUrl.startsWith(`data:${String(value.type)};base64,`);
}

function isOrder(value: unknown): value is FieldWorkOrder {
  if (!isRecord(value)) return false;
  const roles: Array<FieldRole | 'simulation'> = ['field_officer', 'engineer', 'manager', 'simulation'];
  const statuses: WorkOrderStatus[] = ['reported', 'assigned', 'in_progress', 'proof_submitted', 'verified', 'closed'];
  const priorities: WorkPriority[] = ['Routine', 'Standard', 'Urgent'];
  const severities: WorkSeverity[] = ['Routine', 'Low', 'Moderate', 'High'];
  return typeof value.id === 'string'
    && (value.bridgeId === 'atal-setu' || value.bridgeId === 'sudarshan-setu')
    && typeof value.partId === 'string'
    && typeof value.partName === 'string'
    && typeof value.summary === 'string'
    && severities.includes(value.severity as WorkSeverity)
    && priorities.includes(value.priority as WorkPriority)
    && statuses.includes(value.status as WorkOrderStatus)
    && (value.assignedTo === null || typeof value.assignedTo === 'string')
    && typeof value.dueDate === 'string'
    && typeof value.scenario === 'boolean'
    && isPhoto(value.beforePhoto)
    && isPhoto(value.afterPhoto)
    && (value.sendBackNote === null || typeof value.sendBackNote === 'string')
    && typeof value.createdAt === 'string'
    && Array.isArray(value.events)
    && value.events.every((event: unknown) => isRecord(event)
      && statuses.includes(event.status as WorkOrderStatus)
      && typeof event.action === 'string'
      && typeof event.note === 'string'
      && typeof event.actor === 'string'
      && roles.includes(event.role as FieldRole | 'simulation')
      && typeof event.createdAt === 'string');
}

function isDemoRecord(value: unknown): value is DemoRecord {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string'
    && (value.bridgeId === 'atal-setu' || value.bridgeId === 'sudarshan-setu')
    && (value.source === 'Public reference' || value.source === 'Demo data')
    && ['Milestone', 'Inspection', 'Maintenance', 'Workflow', 'Simulation'].includes(String(value.category))
    && typeof value.title === 'string'
    && typeof value.detail === 'string'
    && typeof value.occurredAt === 'string'
    && typeof value.actor === 'string'
    && ['field_officer', 'engineer', 'manager', 'simulation', 'public'].includes(String(value.role));
}

function isEstimateLine(value: unknown): value is EstimateLine {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string'
    && typeof value.label === 'string'
    && typeof value.unit === 'string'
    && typeof value.quantity === 'number'
    && Number.isFinite(value.quantity)
    && value.quantity >= 0
    && typeof value.rate === 'number'
    && Number.isFinite(value.rate)
    && value.rate >= 0
    && (value.rateType === 'assumption' || value.rateType === 'user');
}

export function isDemoState(value: unknown): value is DemoState {
  if (!isRecord(value)) return false;
  const bridgeStates = value.bridges;
  const estimates = value.estimates;
  if (!isRecord(bridgeStates) || !isRecord(estimates)) return false;
  return bridges.every(({ id }) => {
    const bridgeState = bridgeStates[id];
    const estimateLines = estimates[id];
    return isRecord(bridgeState)
      && ['idle', 'active', 'verified'].includes(String(bridgeState.scenario))
      && (bridgeState.scenarioOrderId === null || typeof bridgeState.scenarioOrderId === 'string')
      && Array.isArray(bridgeState.workOrders)
      && bridgeState.workOrders.every(isOrder)
      && Array.isArray(bridgeState.records)
      && bridgeState.records.every(isDemoRecord)
      && Array.isArray(estimateLines)
      && estimateLines.every(isEstimateLine);
  });
}

export function readDemoState(): { state: DemoState; error: string | null } {
  try {
    const saved = localStorage.getItem(DEMO_STATE_KEY);
    if (saved === null) return { state: createInitialDemoState(), error: null };
    const parsed: unknown = JSON.parse(saved);
    if (!isDemoState(parsed)) {
      throw new Error('Saved demo records do not match this version.');
    }
    return { state: parsed, error: null };
  } catch (error) {
    return {
      state: createInitialDemoState(),
      error: error instanceof Error
        ? `Saved demo data could not be read: ${error.message} Use Reset demo to restore it.`
        : 'Saved demo data could not be read. Use Reset demo to restore it.',
    };
  }
}

export function persistDemoState(state: DemoState): string | null {
  try {
    localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(state));
    return null;
  } catch (error) {
    return error instanceof Error
      ? `Demo changes could not be saved in this browser: ${error.message}. Storage may be full.`
      : 'Demo changes could not be saved in this browser. Storage may be full.';
  }
}
