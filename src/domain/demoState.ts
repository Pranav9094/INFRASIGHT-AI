import { assets, type AssetId, type AssetType } from '../data/assets';
import type {
  FieldRole,
  FieldWorkEvent,
  FieldWorkOrder,
  WorkOrderStatus,
  WorkPriority,
  WorkSeverity,
  StoredPhoto,
} from './fieldWorkflow';

export const DEMO_STATE_KEY = 'infrasight.asset-demo.v4';

const validAssetIds = new Set<string>(assets.map((asset) => asset.id));

export interface DemoRecord {
  id: string;
  assetId: AssetId;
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

export interface AssetDemoState {
  scenario: 'idle' | 'active' | 'verified';
  scenarioOrderId: string | null;
  workOrders: FieldWorkOrder[];
  records: DemoRecord[];
}

export type BridgeDemoState = AssetDemoState;

export interface MaintenanceHistoryRecord {
  id: string;
  assetId: AssetId;
  date: string;
  workDone: string;
  status: string;
  cost: number | null;
  source: 'Demo data';
  workOrderId?: string;
}

export interface DemoState {
  assets: Record<AssetId, AssetDemoState>;
  estimates: Record<AssetId, EstimateLine[]>;
  maintenanceHistory: MaintenanceHistoryRecord[];
}

const estimateTemplates: Record<AssetType, EstimateLine[]> = {
  bridge: [
    { id: 'rebound', label: 'Rebound hammer', unit: 'locations', quantity: 0, rate: 750, rateType: 'assumption' },
    { id: 'upv', label: 'UPV', unit: 'locations', quantity: 0, rate: 2250, rateType: 'assumption' },
    { id: 'ndt-agency', label: 'Other NDT agency tests', unit: 'visits', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'sensors', label: 'Sensors', unit: 'units', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'cameras', label: 'Cameras', unit: 'units', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'field-staff', label: 'Field staff', unit: 'days', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'software', label: 'Software', unit: 'months', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'service', label: 'Service charge', unit: 'project', quantity: 0, rate: 0, rateType: 'user' },
  ],
  road: [
    { id: 'iri-survey', label: 'Roughness / IRI survey', unit: 'km', quantity: 0, rate: 4500, rateType: 'assumption' },
    { id: 'deflection', label: 'Deflection / FWD test', unit: 'locations', quantity: 0, rate: 3200, rateType: 'assumption' },
    { id: 'patching', label: 'Pothole & surface patching', unit: 'sq m', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'markings', label: 'Line marking & signage', unit: 'km', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'cameras', label: 'Dashcam / survey cameras', unit: 'units', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'field-staff', label: 'Field staff', unit: 'days', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'software', label: 'Software', unit: 'months', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'service', label: 'Service charge', unit: 'project', quantity: 0, rate: 0, rateType: 'user' },
  ],
  drainage: [
    { id: 'desilting', label: 'Mechanical desilting', unit: 'cu m', quantity: 0, rate: 650, rateType: 'assumption' },
    { id: 'flow-survey', label: 'Hydraulic / CCTV survey', unit: 'km', quantity: 0, rate: 3800, rateType: 'assumption' },
    { id: 'lining-repair', label: 'Lining & joint repair', unit: 'sq m', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'water-sensors', label: 'Water-level / flow sensors', unit: 'units', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'field-staff', label: 'Field staff', unit: 'days', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'software', label: 'Software', unit: 'months', quantity: 0, rate: 0, rateType: 'user' },
    { id: 'service', label: 'Service charge', unit: 'project', quantity: 0, rate: 0, rateType: 'user' },
  ],
};

function createSeedOrder(
  assetId: AssetId,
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
    assetId,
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

function createEstimateLines(type: AssetType): EstimateLine[] {
  return estimateTemplates[type].map((line) => ({ ...line }));
}

export function createInitialDemoState(now = new Date()): DemoState {
  const createdAt = now.toISOString();
  const seedOrders: FieldWorkOrder[] = [
    createSeedOrder(
      'atal-setu',
      'WO-DEMO-ATAL-01',
      'joints',
      'Expansion joints',
      'Routine visual inspection · eastern approach',
      'reported',
      null,
      '2027-01-12',
      createdAt,
    ),
    createSeedOrder(
      'sudarshan-setu',
      'WO-DEMO-SUD-01',
      'anchorages',
      'Cable anchorages',
      'Pre-monsoon anchorage inspection plan',
      'assigned',
      'Field Officer A',
      '2027-02-25',
      createdAt,
    ),
    createSeedOrder(
      'demo-road-nh48',
      'WO-DEMO-RD04-01',
      'pavement',
      'Pavement surface',
      'Sample pothole patching · outer lane (DEMO)',
      'reported',
      null,
      '2027-01-18',
      createdAt,
    ),
    createSeedOrder(
      'demo-drain-north',
      'WO-DEMO-DR12-01',
      'silt-trap',
      'Silt traps & screens',
      'Sample pre-monsoon desilting · Reach 12 (DEMO)',
      'assigned',
      'Field Officer A',
      '2027-01-10',
      createdAt,
    ),
  ];

  const assetStates = Object.fromEntries(
    assets.map((asset) => {
      const orders = seedOrders.filter((order) => order.assetId === asset.id);
      const records: DemoRecord[] = orders.map((order) => ({
        id: `${order.id}-record`,
        assetId: asset.id,
        source: 'Demo data',
        category: 'Maintenance',
        title: order.summary,
        detail: 'Planned demonstration task; not an actual inspection finding.',
        occurredAt: createdAt,
        actor: 'Manager',
        role: 'manager',
        workOrderId: order.id,
      }));
      return [asset.id, { scenario: 'idle', scenarioOrderId: null, workOrders: orders, records }];
    }),
  ) as Record<AssetId, AssetDemoState>;

  const estimates = Object.fromEntries(
    assets.map((asset) => [asset.id, createEstimateLines(asset.type)]),
  ) as Record<AssetId, EstimateLine[]>;

  const maintenanceHistory: MaintenanceHistoryRecord[] = [
    {
      id: 'MH-DEMO-01',
      assetId: 'atal-setu',
      date: '2026-11-18',
      workDone: 'Expansion joint seal inspection and debris clearing · Span 14 (DEMO)',
      status: 'Completed',
      cost: 42500,
      source: 'Demo data',
    },
    {
      id: 'MH-DEMO-02',
      assetId: 'sudarshan-setu',
      date: '2026-11-29',
      workDone: 'Cable anchorage enclosure resealing check (DEMO)',
      status: 'Completed',
      cost: null,
      source: 'Demo data',
    },
    {
      id: 'MH-DEMO-03',
      assetId: 'demo-road-nh48',
      date: '2026-12-05',
      workDone: 'Cold-mix pothole patching at Km 2.4 outer lane (DEMO)',
      status: 'Completed',
      cost: 28400,
      source: 'Demo data',
    },
    {
      id: 'MH-DEMO-04',
      assetId: 'demo-drain-north',
      date: '2026-12-11',
      workDone: 'Mechanical silt removal at north culvert screen (DEMO)',
      status: 'Completed',
      cost: 19200,
      source: 'Demo data',
    },
    {
      id: 'MH-DEMO-05',
      assetId: 'demo-road-ring',
      date: '2026-12-14',
      workDone: 'Granular shoulder regrading near Km 1.8 (DEMO)',
      status: 'Completed',
      cost: null,
      source: 'Demo data',
    },
  ];

  return { assets: assetStates, estimates, maintenanceHistory };
}

export function appendClosedWorkToHistory(
  history: readonly MaintenanceHistoryRecord[],
  order: FieldWorkOrder,
  closedAt: string,
  note: string,
): MaintenanceHistoryRecord[] {
  const alreadyExists = history.some(
    (entry) => entry.workOrderId === order.id || entry.id === `MH-${order.id}`,
  );
  if (alreadyExists) {
    return [...history];
  }
  const entry: MaintenanceHistoryRecord = {
    id: `MH-${order.id}`,
    assetId: order.assetId,
    date: closedAt.slice(0, 10),
    workDone: `${order.summary} (${order.partName}) · ${note}`,
    status: 'Closed',
    cost: null,
    source: 'Demo data',
    workOrderId: order.id,
  };
  return [entry, ...history];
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
    && validAssetIds.has(String(value.assetId))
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
    && validAssetIds.has(String(value.assetId))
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

function isMaintenanceHistoryRecord(value: unknown): value is MaintenanceHistoryRecord {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string'
    && validAssetIds.has(String(value.assetId))
    && typeof value.date === 'string'
    && typeof value.workDone === 'string'
    && typeof value.status === 'string'
    && (value.cost === null || (typeof value.cost === 'number' && Number.isFinite(value.cost) && value.cost >= 0))
    && value.source === 'Demo data'
    && (value.workOrderId === undefined || typeof value.workOrderId === 'string');
}

export function isDemoState(value: unknown): value is DemoState {
  if (!isRecord(value)) return false;
  const assetStates = value.assets;
  const estimates = value.estimates;
  const history = value.maintenanceHistory;
  if (!isRecord(assetStates) || !isRecord(estimates) || !Array.isArray(history)) return false;
  if (!history.every(isMaintenanceHistoryRecord)) return false;
  return assets.every(({ id }) => {
    const assetState = assetStates[id];
    const estimateLines = estimates[id];
    return isRecord(assetState)
      && ['idle', 'active', 'verified'].includes(String(assetState.scenario))
      && (assetState.scenarioOrderId === null || typeof assetState.scenarioOrderId === 'string')
      && Array.isArray(assetState.workOrders)
      && assetState.workOrders.every(isOrder)
      && Array.isArray(assetState.records)
      && assetState.records.every(isDemoRecord)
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
