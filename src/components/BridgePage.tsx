import { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Gauge,
} from 'lucide-react';
import {
  getBridgePart,
  type BridgeDefinition,
  type BridgeId,
} from '../data/bridges';
import type { BridgeDemoState, DemoRecord } from '../domain/demoState';
import type { BridgeRiskResult } from '../domain/bridgeRisk';
import type { FieldWorkOrder } from '../domain/fieldWorkflow';
import type { BridgeWeatherStatus } from '../hooks/useBridgeWeather';
import { BridgeSchematic } from './BridgeSchematic';
import { AreaWeatherPanel } from './weather-components/AreaWeatherPanel';

type BridgeTab = 'Condition' | 'Inspection & NDT' | 'Maintenance' | 'Records';

export function BridgePage({
  bridge,
  state,
  risk,
  weather,
  initialPartId,
  onRunScenario,
  onOpenFieldWork,
  onSelectBridge,
}: {
  bridge: BridgeDefinition;
  state: BridgeDemoState;
  risk: BridgeRiskResult;
  weather: BridgeWeatherStatus;
  initialPartId?: string;
  onRunScenario: () => void;
  onOpenFieldWork: () => void;
  onSelectBridge: (bridgeId: BridgeId) => void;
}) {
  const [activeTab, setActiveTab] = useState<BridgeTab>('Condition');
  const [selectedPartId, setSelectedPartId] = useState(
    initialPartId ?? (state.scenario === 'active' ? bridge.scenarioPartId : bridge.parts[0].id),
  );
  const [recordFilter, setRecordFilter] = useState<'All records' | 'Public reference' | 'Demo data'>('All records');
  const [downloadMessage, setDownloadMessage] = useState('');
  const selectedPart = getBridgePart(bridge, selectedPartId);
  const watchPartId = state.scenario === 'active' ? bridge.scenarioPartId : null;

  const records = useMemo(() => {
    const publicRecords: DemoRecord[] = bridge.milestones.map((milestone) => ({
      id: `${bridge.id}-${milestone.date}-${milestone.title}`,
      bridgeId: bridge.id,
      source: 'Public reference',
      category: 'Milestone',
      title: milestone.title,
      detail: `Source: ${bridge.sources.find((source) => source.id === milestone.sourceId)?.title ?? 'Public source'}`,
      occurredAt: parseMilestoneDate(milestone.date),
      actor: 'Public reference',
      role: 'public',
    }));
    return [...publicRecords, ...state.records]
      .filter((record) => recordFilter === 'All records' || record.source === recordFilter)
      .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
  }, [bridge, recordFilter, state.records]);

  function downloadRecords() {
    try {
      const rows = [
        ['Bridge', 'Source', 'Category', 'Date', 'Title', 'Details', 'Role', 'Actor'],
        ...records.map((record) => [
          bridge.shortName,
          record.source,
          record.category,
          record.occurredAt,
          record.title,
          record.detail,
          record.role,
          record.actor,
        ]),
      ];
      const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${bridge.id}-records.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      setDownloadMessage('CSV download started.');
    } catch (error) {
      setDownloadMessage(error instanceof Error ? `CSV export failed: ${error.message}` : 'CSV export failed.');
    }
  }

  return (
    <div className="page-content bridge-page">
      <div className="page-heading page-heading--bridge">
        <div>
          <div className="eyebrow">BRIDGE PROFILE · PUBLIC REFERENCE</div>
          <h1>{bridge.shortName}</h1>
          <p>{bridge.route}</p>
        </div>
        <label className="bridge-picker">
          <span>Structure</span>
          <select
            aria-label="Select bridge"
            value={bridge.id}
            onChange={(event) => onSelectBridge(event.currentTarget.value as BridgeId)}
          >
            <option value="atal-setu">Atal Setu</option>
            <option value="sudarshan-setu">Sudarshan Setu</option>
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </label>
      </div>

      <div className="demo-disclaimer">
        Inspection and maintenance records are simulated for demonstration. Not issued by MMRDA or the Government of Gujarat.
      </div>

      {state.scenario !== 'idle' && (
        <div className="simulation-banner" role="status">
          <span className="simulation-icon"><Gauge size={17} /></span>
          <span>
            <strong>Simulation</strong>
            {state.scenario === 'active'
              ? ` · ${bridge.scenarioName} is active; demo score is elevated.`
              : ' · Engineer verification complete; score has returned to the normal demo profile.'}
          </span>
          <span className="source-chip source-chip--simulation">DEMO ONLY</span>
        </div>
      )}

      <nav className="bridge-tabs" aria-label={`${bridge.shortName} sections`}>
        {(['Condition', 'Inspection & NDT', 'Maintenance', 'Records'] as const).map((tab) => (
          <button
            type="button"
            key={tab}
            className={activeTab === tab ? 'is-active' : ''}
            aria-current={activeTab === tab ? 'page' : undefined}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </nav>

      {activeTab === 'Condition' && (
        <ConditionTab
          bridge={bridge}
          state={state}
          risk={risk}
          weather={weather}
          selectedPartId={selectedPart.id}
          selectedPart={selectedPart}
          watchPartId={watchPartId}
          onSelectPart={setSelectedPartId}
          onRunScenario={onRunScenario}
        />
      )}
      {activeTab === 'Inspection & NDT' && (
        <NdtTab bridge={bridge} activeScenario={state.scenario === 'active'} />
      )}
      {activeTab === 'Maintenance' && (
        <MaintenanceTab bridge={bridge} workOrders={state.workOrders} onOpenFieldWork={onOpenFieldWork} />
      )}
      {activeTab === 'Records' && (
        <RecordsTab
          bridge={bridge}
          records={records}
          recordFilter={recordFilter}
          setRecordFilter={setRecordFilter}
          downloadRecords={downloadRecords}
          downloadMessage={downloadMessage}
        />
      )}
    </div>
  );
}

function ConditionTab({
  bridge,
  state,
  risk,
  weather,
  selectedPartId,
  selectedPart,
  watchPartId,
  onSelectPart,
  onRunScenario,
}: {
  bridge: BridgeDefinition;
  state: BridgeDemoState;
  risk: BridgeRiskResult;
  weather: BridgeWeatherStatus;
  selectedPartId: string;
  selectedPart: ReturnType<typeof getBridgePart>;
  watchPartId: string | null;
  onSelectPart: (partId: string) => void;
  onRunScenario: () => void;
}) {
  return (
    <>
      <section className="condition-hero">
        <div className="condition-schematic">
          <div className="schematic-heading">
            <span>STRUCTURAL OVERVIEW</span>
            <span className="source-chip source-chip--demo">DEMO CONDITION</span>
          </div>
          <BridgeSchematic
            bridge={bridge}
            selectedPartId={selectedPartId}
            watchPartId={watchPartId}
            onSelect={onSelectPart}
          />
        </div>
        <aside className="condition-score">
          <span className="eyebrow">RISK SCORE · DEMO PROFILE</span>
          <div className="condition-score-value">{risk.score}<span>/100</span></div>
          <span className={`risk-pill risk-pill--${risk.band.toLowerCase()}`}>
            <i /> {risk.band} risk
          </span>
          <p>Higher scores indicate higher relative risk in this illustrative scoring model.</p>
          <button
            type="button"
            className="button button--gold"
            onClick={onRunScenario}
            disabled={state.scenario !== 'idle'}
          >
            {state.scenario === 'idle' ? 'Run demo scenario' : state.scenario === 'active' ? 'Scenario active' : 'Scenario verified'}
          </button>
        </aside>
      </section>

      <section className="condition-detail-grid">
        <article className="panel part-detail-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SELECTED COMPONENT</span>
              <h2>{selectedPart.name}</h2>
            </div>
            <span className={`risk-pill risk-pill--${watchPartId === selectedPart.id ? 'medium' : 'low'}`}>
              <i /> {watchPartId === selectedPart.id ? 'Watch · simulated' : 'Low · demo baseline'}
            </span>
          </div>
          <div className="part-facts-grid">
            <PartFact label="What it does" value={selectedPart.purpose} />
            {selectedPart.material !== null && <PartFact label="Material" value={selectedPart.material} />}
            <PartFact label="What to watch for" value={selectedPart.watchFor} />
            <PartFact label="How it is checked" value={selectedPart.checkedBy} />
            <PartFact
              label="Last demo observation"
              value={watchPartId === selectedPart.id ? selectedPart.scenarioObservation : selectedPart.baselineObservation}
            />
            <PartFact label="Next action" value={selectedPart.nextAction} />
          </div>
          <span className="source-chip source-chip--demo">SIMULATED INSPECTION DATA</span>
        </article>

        <article className="panel score-breakdown-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">WEIGHTED INDICATORS</span>
              <h2>Why this score?</h2>
            </div>
            <span className="source-chip source-chip--demo">DEMO DATA</span>
          </div>
          <div className="risk-factor-list">
            {risk.factors.map((factor) => (
              <div className="risk-factor" key={factor.label}>
                <div className="risk-factor-copy">
                  <strong>{factor.label}</strong>
                  <span>{factor.risk} risk × {factor.weight}% = {factor.points.toFixed(1)} points</span>
                </div>
                <div className="risk-factor-bar" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, factor.points / 40 * 100)}%` }} />
                </div>
                <strong className="risk-factor-points">{factor.points.toFixed(1)}</strong>
              </div>
            ))}
          </div>
          <div className="risk-total">
            <span>Total score</span><strong>{risk.score} · {risk.band}</strong>
          </div>
          <p className="weight-note">Weights: 40% NDT · 25% visual · 15% traffic · 10% water · 10% age / repairs. Proposal awaiting expert review.</p>
        </article>
      </section>

      <AreaWeatherPanel bridge={bridge} weather={weather} />
    </>
  );
}

function PartFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="part-fact">
      <span>{label}</span>
      <p>{value}</p>
    </div>
  );
}

function NdtTab({
  bridge,
  activeScenario,
}: {
  bridge: BridgeDefinition;
  activeScenario: boolean;
}) {
  const [partFilter, setPartFilter] = useState('All components');
  const parts = [...new Set(bridge.ndtExamples.map((example) => example.partName))];
  const examples = bridge.ndtExamples.filter((example) => (
    (partFilter === 'All components' || example.partName === partFilter)
    && (!activeScenario || example.partId !== bridge.scenarioPartId)
  ));
  const scenarioRow = activeScenario
    ? {
      partId: bridge.scenarioPartId,
      partName: bridge.parts.find((part) => part.id === bridge.scenarioPartId)?.name ?? 'Affected component',
      test: bridge.id === 'atal-setu' ? 'Bearing movement check' : 'Anchorage moisture check',
      reading: bridge.id === 'atal-setu' ? 'Measurement required' : 'Moisture noted · demo',
      meaning: bridge.scenarioFinding,
      result: 'Watch' as const,
      date: '23 Dec 2026',
    }
    : null;
  const filteredScenario = scenarioRow !== null
    && (partFilter === 'All components' || scenarioRow.partName === partFilter)
    ? [scenarioRow]
    : [];

  return (
    <div className="tab-content">
      <div className="section-title-row">
        <div>
          <span className="eyebrow">TEST METHODS MATCHED TO MATERIAL</span>
          <h2>Inspection & NDT</h2>
          <p>Every reading below is demo data, not an actual bridge inspection.</p>
        </div>
        <label className="filter-control">
          Component
          <select value={partFilter} onChange={(event) => setPartFilter(event.currentTarget.value)}>
            <option>All components</option>
            {parts.map((part) => <option key={part}>{part}</option>)}
            {scenarioRow !== null && !parts.includes(scenarioRow.partName) && (
              <option>{scenarioRow.partName}</option>
            )}
          </select>
        </label>
      </div>

      <article className="panel table-panel">
        <div className="panel-heading">
          <h3>Sample inspection register</h3>
          <span className="source-chip source-chip--demo">DEMO DATA</span>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Component</th><th>Test</th><th>Demo reading</th><th>Meaning</th><th>Standard</th><th>Date</th><th>Result</th></tr>
            </thead>
            <tbody>
              {[...examples, ...filteredScenario].map((example, index) => {
                const finding = activeScenario && example.partId === bridge.scenarioPartId;
                const result = finding ? 'Watch' : example.result;
                return (
                  <tr key={`${example.partId}-${example.test}-${index}`}>
                    <td>{example.partName}</td>
                    <td>{example.test}</td>
                    <td className="tabular">{finding && example.test !== scenarioRow?.test ? 'Illustrative only' : example.reading}</td>
                    <td>{example.meaning}</td>
                    <td>{'standard' in example ? example.standard : '—'}</td>
                    <td>{example.date}</td>
                    <td><span className={`result-pill result-pill--${result.toLowerCase()}`}>{result}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="table-note">Rebound hammer is shown only for concrete. Select material-specific methods with a qualified inspection agency.</p>
      </article>
    </div>
  );
}

function MaintenanceTab({
  bridge,
  workOrders,
  onOpenFieldWork,
}: {
  bridge: BridgeDefinition;
  workOrders: FieldWorkOrder[];
  onOpenFieldWork: () => void;
}) {
  const openOrders = workOrders.filter((order) => order.status !== 'closed');
  return (
    <div className="tab-content maintenance-grid">
      <article className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">WORK TRACKER</span>
            <h2>Work orders</h2>
          </div>
          <span className="source-chip source-chip--demo">DEMO DATA</span>
        </div>
        <p className="panel-intro">{openOrders.length} open · {workOrders.length - openOrders.length} closed in this demo.</p>
        <div className="maintenance-orders">
          {workOrders.length === 0 ? (
            <p className="inline-empty">No work orders yet. Create a field report to start the workflow.</p>
          ) : workOrders.map((order) => (
            <div className="maintenance-order" key={order.id}>
              <div className="order-id">{order.id}</div>
              <div className="maintenance-order-main">
                <strong>{order.summary}</strong>
                <span>{order.partName} · {order.assignedTo ?? 'Awaiting assignment'} · Due {order.dueDate}</span>
              </div>
              <span className={`workflow-pill workflow-pill--${order.status}`}>{order.status.replaceAll('_', ' ')}</span>
            </div>
          ))}
        </div>
        <button type="button" className="button button--primary" onClick={onOpenFieldWork}>
          Open Field Work <ArrowUpRight size={14} />
        </button>
      </article>

      <article className="panel schedule-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">PREVENTIVE SCHEDULE</span>
            <h2>Inspection plan</h2>
          </div>
          <span className="source-chip source-chip--demo">DEMO PLAN</span>
        </div>
        <ol className="schedule-list">
          {bridge.schedule.map((item) => (
            <li key={item.task}>
              <CalendarDays size={16} aria-hidden="true" />
              <div><strong>{item.task}</strong><span>{item.when}</span></div>
              <time>{item.date}</time>
            </li>
          ))}
        </ol>
        <p className="table-note">Dates are editable demo planning examples, not dates issued by the bridge owner.</p>
      </article>
    </div>
  );
}

function RecordsTab({
  bridge,
  records,
  recordFilter,
  setRecordFilter,
  downloadRecords,
  downloadMessage,
}: {
  bridge: BridgeDefinition;
  records: DemoRecord[];
  recordFilter: 'All records' | 'Public reference' | 'Demo data';
  setRecordFilter: (filter: 'All records' | 'Public reference' | 'Demo data') => void;
  downloadRecords: () => void;
  downloadMessage: string;
}) {
  return (
    <div className="tab-content">
      <div className="section-title-row">
        <div>
          <span className="eyebrow">SOURCE-TRACEABLE HISTORY</span>
          <h2>Records</h2>
          <p>Public milestones and demo operations are visually separated.</p>
        </div>
        <div className="records-actions">
          <label className="filter-control">
            Record type
            <select
              value={recordFilter}
              onChange={(event) => setRecordFilter(event.currentTarget.value as typeof recordFilter)}
            >
              <option>All records</option>
              <option>Public reference</option>
              <option>Demo data</option>
            </select>
          </label>
          <button type="button" className="button button--secondary" onClick={downloadRecords}>
            <ArrowDownToLine size={14} /> Download CSV
          </button>
        </div>
      </div>

      {downloadMessage && <p className="inline-feedback" role="status">{downloadMessage}</p>}

      <section className="facts-grid">
        <article className="panel facts-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">CONSTRUCTION & ASSET FACTS</span><h3>Public references</h3></div>
            <a className="source-chip source-chip--public" href={bridge.sources[0].url} target="_blank" rel="noreferrer">
              Main reference <ArrowUpRight size={12} />
            </a>
          </div>
          <dl className="public-facts">
            {bridge.facts.map((fact) => {
              const source = bridge.sources.find((item) => item.id === fact.sourceId);
              return (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}{fact.note && <small>{fact.note}</small>}</dd>
                  {source && <a href={source.url} target="_blank" rel="noreferrer" aria-label={`Source for ${fact.label}`}>Source <ArrowUpRight size={10} /></a>}
                </div>
              );
            })}
          </dl>
          <div className="source-list">
            {bridge.sources.map((source) => (
              <a key={source.id} href={source.url} target="_blank" rel="noreferrer">
                <span>{source.type}</span>{source.title}<ArrowUpRight size={12} />
              </a>
            ))}
          </div>
        </article>

        <article className="panel timeline-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">TIMELINE</span><h3>Milestones & activity</h3></div>
            <span className="source-chip source-chip--demo">PUBLIC + DEMO</span>
          </div>
          <ol className="record-timeline">
            {records.map((record) => (
              <li key={record.id} className={record.source === 'Public reference' ? 'timeline-public' : 'timeline-demo'}>
                <i className="timeline-dot" />
                <div>
                  <div className="timeline-meta">
                    <time>{formatDate(record.occurredAt)}</time>
                    <span className={`source-chip ${record.source === 'Public reference' ? 'source-chip--public' : 'source-chip--demo'}`}>
                      {record.source}
                    </span>
                  </div>
                  <strong>{record.title}</strong>
                  <p>{record.detail}</p>
                  {record.source === 'Demo data' && (
                    <span className="timeline-actor">{record.actor} · {record.role.replace('_', ' ')}</span>
                  )}
                </div>
              </li>
            ))}
            {records.length === 0 && <li className="inline-empty">No records match this filter. Choose another record type.</li>}
          </ol>
        </article>
      </section>
    </div>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value));
}

function parseMilestoneDate(value: string): string {
  const monthDate = /^([A-Za-z]{3}) (\d{4})$/.exec(value);
  if (monthDate) return new Date(`${monthDate[1]} 1, ${monthDate[2]} 00:00:00 GMT`).toISOString();
  const parsed = new Date(`${value} 00:00:00 GMT`);
  return parsed.toISOString();
}

function csvCell(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}
