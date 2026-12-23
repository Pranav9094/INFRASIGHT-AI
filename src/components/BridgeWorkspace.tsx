import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  Landmark,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { bridges, getBridge, getBridgePart, getRiskFactors, type BridgeId } from '../data/bridges';
import {
  createInitialDemoState,
  persistDemoState,
  readDemoState,
  type DemoRecord,
  type DemoState,
} from '../domain/demoState';
import { calculateBridgeRisk, type BridgeRiskResult } from '../domain/bridgeRisk';
import {
  transitionFieldWork,
  type FieldAction,
  type FieldRole,
  type FieldWorkOrder,
  type StoredPhoto,
  type WorkSeverity,
} from '../domain/fieldWorkflow';
import { FieldWorkflowError } from '../domain/fieldWorkflow';
import { useBridgeWeather } from '../hooks/useBridgeWeather';
import './product.css';

const FieldWorkPage = lazy(() => import('./FieldWorkPage').then(({ FieldWorkPage: page }) => ({ default: page })));
const BridgePage = lazy(() => import('./BridgePage').then(({ BridgePage: page }) => ({ default: page })));
const OverviewPage = lazy(() => import('./OverviewPage').then(({ OverviewPage: page }) => ({ default: page })));
const ReportsPlanPage = lazy(() => import('./ReportsPlanPage').then(({ ReportsPlanPage: page }) => ({ default: page })));

type Screen = 'Overview' | 'Bridge' | 'Field Work' | 'Reports & Plan';

const navigation: { name: Screen; icon: typeof LayoutDashboard }[] = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Bridge', icon: Landmark },
  { name: 'Field Work', icon: ClipboardList },
  { name: 'Reports & Plan', icon: BarChart3 },
];

const roleActors: Record<FieldRole, string> = {
  field_officer: 'Field Officer A',
  engineer: 'Engineer',
  manager: 'Manager',
};

function createId(prefix: string): string {
  const suffix = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${suffix}`;
}

function dateAfterDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function demoRecord({
  bridgeId,
  category,
  title,
  detail,
  actor,
  role,
  occurredAt = new Date().toISOString(),
  workOrderId,
}: Omit<DemoRecord, 'id' | 'source'>): DemoRecord {
  return {
    id: createId('REC'),
    bridgeId,
    source: 'Demo data',
    category,
    title,
    detail,
    occurredAt,
    actor,
    role,
    ...(workOrderId === undefined ? {} : { workOrderId }),
  };
}

export function BridgeWorkspace() {
  const [initialState] = useState(readDemoState);
  const [demoState, setDemoState] = useState(initialState.state);
  const demoStateRef = useRef(initialState.state);
  const [persistenceError, setPersistenceError] = useState(initialState.error);
  const [notice, setNotice] = useState('');
  const [screen, setScreen] = useState<Screen>('Overview');
  const [selectedBridgeId, setSelectedBridgeId] = useState<BridgeId>('atal-setu');
  const [selectedPartId, setSelectedPartId] = useState<string | undefined>();
  const [activeRole, setActiveRole] = useState<FieldRole>('field_officer');
  const { weather, storageError: weatherStorageError } = useBridgeWeather();
  const selectedBridge = getBridge(selectedBridgeId);
  const currentBridgeState = demoState.bridges[selectedBridgeId];

  const risks = useMemo(() => Object.fromEntries(bridges.map((bridge) => {
    const state = demoState.bridges[bridge.id];
    const profile = state.scenario === 'active' ? bridge.scenarioRisk : bridge.normalRisk;
    return [bridge.id, calculateBridgeRisk(getRiskFactors(profile))];
  })) as Record<BridgeId, BridgeRiskResult>, [demoState]);

  function commit(nextState: DemoState) {
    demoStateRef.current = nextState;
    setDemoState(nextState);
    setPersistenceError(persistDemoState(nextState));
  }

  function openBridge(bridge: typeof bridges[number], partId?: string) {
    setSelectedBridgeId(bridge.id);
    setSelectedPartId(partId);
    setScreen('Bridge');
  }

  function selectBridge(bridgeId: BridgeId) {
    setSelectedBridgeId(bridgeId);
    setSelectedPartId(undefined);
  }

  function runScenario(bridgeId: BridgeId) {
    const current = demoStateRef.current;
    const state = current.bridges[bridgeId];
    if (state.scenario !== 'idle') {
      setNotice('Reset the demo before running this bridge scenario again.');
      return;
    }

    const bridge = getBridge(bridgeId);
    const part = getBridgePart(bridge, bridge.scenarioPartId);
    const id = createId('WO-SIM');
    const now = new Date().toISOString();
    const order: FieldWorkOrder = {
      id,
      bridgeId,
      partId: part.id,
      partName: part.name,
      summary: `${bridge.scenarioName} · investigation`,
      severity: 'Moderate',
      priority: 'Urgent',
      status: 'reported',
      assignedTo: null,
      dueDate: dateAfterDays(7),
      scenario: true,
      beforePhoto: null,
      afterPhoto: null,
      sendBackNote: null,
      createdAt: now,
      events: [{
        status: 'reported',
        action: 'scenario',
        note: bridge.scenarioFinding,
        actor: 'Demo scenario',
        role: 'simulation',
        createdAt: now,
      }],
    };
    const record = demoRecord({
      bridgeId,
      category: 'Simulation',
      title: `Demo scenario started · ${bridge.scenarioName}`,
      detail: bridge.scenarioFinding,
      actor: 'Demo scenario',
      role: 'simulation',
      occurredAt: now,
      workOrderId: id,
    });
    commit({
      ...current,
      bridges: {
        ...current.bridges,
        [bridgeId]: {
          ...state,
          scenario: 'active',
          scenarioOrderId: id,
          workOrders: [order, ...state.workOrders],
          records: [record, ...state.records],
        },
      },
    });
    setNotice(`${bridge.shortName} simulation started. The demo finding is amber; assign its work order to continue.`);
    setSelectedBridgeId(bridgeId);
    setSelectedPartId(bridge.scenarioPartId);
    setScreen('Bridge');
  }

  function reportIssue(
    bridgeId: BridgeId,
    partId: string,
    severity: WorkSeverity,
    note: string,
    photo: StoredPhoto,
  ) {
    const bridge = getBridge(bridgeId);
    const part = getBridgePart(bridge, partId);
    const id = createId('WO-ISSUE');
    const now = new Date().toISOString();
    const actor = roleActors.field_officer;
    const order: FieldWorkOrder = {
      id,
      bridgeId,
      partId,
      partName: part.name,
      summary: `${severity} field observation · ${part.name}`,
      severity,
      priority: severity === 'High' ? 'Urgent' : 'Standard',
      status: 'reported',
      assignedTo: null,
      dueDate: dateAfterDays(severity === 'High' ? 2 : 7),
      scenario: false,
      beforePhoto: photo,
      afterPhoto: null,
      sendBackNote: null,
      createdAt: now,
      events: [{
        status: 'reported',
        action: 'report',
        note,
        actor,
        role: 'field_officer',
        createdAt: now,
      }],
    };
    const record = demoRecord({
      bridgeId,
      category: 'Inspection',
      title: order.summary,
      detail: `${note} · Issue photo: ${photo.name}`,
      actor,
      role: 'field_officer',
      occurredAt: now,
      workOrderId: id,
    });
    const current = demoStateRef.current;
    const bridgeState = current.bridges[bridgeId];
    commit({
      ...current,
      bridges: {
        ...current.bridges,
        [bridgeId]: {
          ...bridgeState,
          workOrders: [order, ...bridgeState.workOrders],
          records: [record, ...bridgeState.records],
        },
      },
    });
    setNotice(`${bridge.shortName} field report added as demo data.`);
  }

  function applyWorkAction(workOrderId: string, action: FieldAction) {
    const current = demoStateRef.current;
    const workOrder = Object.values(current.bridges)
      .flatMap((state) => state.workOrders)
      .find((order) => order.id === workOrderId);
    if (!workOrder) {
      setNotice('That work order could not be found. Reset demo if saved data is invalid.');
      return;
    }

    try {
      const actor = roleActors[activeRole];
      const occurredAt = new Date().toISOString();
      const updatedOrder = transitionFieldWork(
        workOrder,
        { ...action, at: occurredAt },
        activeRole,
        actor,
      );
      const parentState = current.bridges[workOrder.bridgeId];
      const scenarioVerified = action.type === 'verify' && workOrder.scenario;
      const titleByAction: Record<FieldAction['type'], string> = {
        assign: 'Work order assigned',
        start: 'Field work started',
        'submit-proof': 'After-photo proof submitted',
        verify: scenarioVerified ? 'Demo finding verified' : 'Engineer verified submitted proof',
        'send-back': 'Work returned for correction',
        'set-priority': 'Work priority updated',
        close: 'Manager closed verified work',
      };
      const finalEvent = updatedOrder.events[updatedOrder.events.length - 1];
      const record = demoRecord({
        bridgeId: workOrder.bridgeId,
        category: scenarioVerified ? 'Simulation' : 'Workflow',
        title: titleByAction[action.type],
        detail: finalEvent.note,
        actor,
        role: activeRole,
        occurredAt,
        workOrderId,
      });
      const updatedBridgeState = {
        ...parentState,
        scenario: scenarioVerified ? 'verified' as const : parentState.scenario,
        workOrders: parentState.workOrders.map((order) => (
          order.id === workOrderId ? updatedOrder : order
        )),
        records: [record, ...parentState.records],
      };
      commit({
        ...current,
        bridges: { ...current.bridges, [workOrder.bridgeId]: updatedBridgeState },
      });
      setNotice(`${titleByAction[action.type]} · ${workOrder.id}`);
    } catch (error) {
      if (error instanceof FieldWorkflowError) {
        setNotice(error.message);
        return;
      }
      setNotice(error instanceof Error ? `Action failed: ${error.message}` : 'Action failed.');
    }
  }

  function updateEstimate(bridgeId: BridgeId, lineId: string, field: 'quantity' | 'rate', value: number) {
    if (!Number.isFinite(value) || value < 0) {
      setNotice('Enter a non-negative number for quantities and rates.');
      return;
    }
    const current = demoStateRef.current;
    const lines = current.estimates[bridgeId];
    if (!lines.some((line) => line.id === lineId)) {
      setNotice('Estimate row not found.');
      return;
    }
    commit({
      ...current,
      estimates: {
        ...current.estimates,
        [bridgeId]: lines.map((line) => line.id === lineId ? { ...line, [field]: value } : line),
      },
    });
  }

  function resetDemo() {
    const resetState = createInitialDemoState();
    commit(resetState);
    setNotice('Demo reset to the initial bridge records and planning rates.');
  }

  const activeTitle = screen === 'Bridge' ? selectedBridge.shortName : screen;
  const globalStorageError = persistenceError ?? weatherStorageError;

  return (
    <div className="product-shell">
      <aside className="product-sidebar" aria-label="Main navigation">
        <button type="button" className="product-brand" onClick={() => setScreen('Overview')}>
          <span className="brand-icon"><Landmark size={19} /></span>
          <span><strong>INFRA-SIGHT</strong><small>BRIDGE OPERATIONS</small></span>
        </button>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="desktop-nav">
          {navigation.map(({ name, icon: Icon }) => (
            <button
              type="button"
              key={name}
              className={`nav-item${screen === name ? ' is-active' : ''}`}
              aria-current={screen === name ? 'page' : undefined}
              onClick={() => setScreen(name)}
            >
              <Icon size={17} aria-hidden="true" /><span>{name}</span>
              {name === 'Field Work' && <span className="nav-count">{Object.values(demoState.bridges).reduce((count, state) => count + state.workOrders.filter((order) => order.status !== 'closed').length, 0)}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-privacy"><ShieldCheck size={15} /><span>No account · saved in this browser</span></div>
          <span>INFRA-SIGHT · DEMO BUILD</span>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="product-topbar">
          <div className="topbar-page-label">{activeTitle}</div>
          <div className="topbar-tools">
            <div className="source-legend" aria-label="Data source legend">
              <span><i className="legend-dot legend-dot--public" /> Public reference</span>
              <span><i className="legend-dot legend-dot--live" /> Live</span>
              <span><i className="legend-dot legend-dot--demo" /> Demo data</span>
            </div>
            <button type="button" className="button button--reset" onClick={resetDemo}>
              <RotateCcw size={14} /> Reset demo
            </button>
          </div>
        </header>

        <main className="workspace-content">
          {globalStorageError !== null && (
            <div className="global-alert" role="alert">
              <strong>Storage notice</strong> {globalStorageError}
              <span>Export important records before clearing browser storage.</span>
            </div>
          )}
          {notice && <p className="global-notice" role="status">{notice}</p>}

          <Suspense fallback={<div className="screen-loading" role="status">Loading screen…</div>}>
            {screen === 'Overview' && (
              <OverviewPage
                bridges={bridges}
                demoState={demoState}
                risks={risks}
                weather={weather}
                onOpenBridge={openBridge}
                onRunScenario={(bridge) => runScenario(bridge.id)}
              />
            )}
            {screen === 'Bridge' && (
              <BridgePage
                key={`${selectedBridgeId}-${currentBridgeState.scenario}`}
                bridge={selectedBridge}
                state={currentBridgeState}
                risk={risks[selectedBridgeId]}
                weather={weather[selectedBridgeId]}
                initialPartId={selectedPartId}
                onRunScenario={() => runScenario(selectedBridgeId)}
                onOpenFieldWork={() => setScreen('Field Work')}
                onSelectBridge={selectBridge}
              />
            )}
            {screen === 'Field Work' && (
              <FieldWorkPage
                demoState={demoState}
                activeRole={activeRole}
                onRoleChange={setActiveRole}
                onAction={applyWorkAction}
                onReport={reportIssue}
              />
            )}
            {screen === 'Reports & Plan' && (
              <ReportsPlanPage
                bridge={selectedBridge}
                demoState={currentBridgeState}
                risk={risks[selectedBridgeId]}
                weather={weather[selectedBridgeId]}
                estimates={demoState.estimates[selectedBridgeId]}
                onSelectBridge={selectBridge}
                onEstimateChange={(lineId, field, value) => updateEstimate(selectedBridgeId, lineId, field, value)}
              />
            )}
          </Suspense>
        </main>

        <footer className="product-footer">
          <span>INFRA-SIGHT <i>·</i> DECISION SUPPORT</span>
          <p>Decision support only; a qualified engineer makes the final call.</p>
        </footer>
      </div>

      <nav className="mobile-nav" aria-label="Bottom navigation">
        {navigation.map(({ name, icon: Icon }) => (
          <button
            type="button"
            key={name}
            className={screen === name ? 'is-active' : ''}
            aria-current={screen === name ? 'page' : undefined}
            onClick={() => setScreen(name)}
          >
            <Icon size={17} aria-hidden="true" /><span>{name}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
