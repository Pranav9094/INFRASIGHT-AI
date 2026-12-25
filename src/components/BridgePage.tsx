import { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Gauge,
} from 'lucide-react';
import {
  ASSET_TYPE_LABELS,
  assets,
  getAssetPart,
  type AssetDefinition,
  type AssetId,
} from '../data/assets';
import type { AssetDemoState, DemoRecord } from '../domain/demoState';
import type { BridgeRiskResult } from '../domain/bridgeRisk';
import type { FieldWorkOrder } from '../domain/fieldWorkflow';
import type { BridgeWeatherStatus } from '../hooks/useBridgeWeather';
import { BridgeSchematic } from './BridgeSchematic';
import { AreaWeatherPanel } from './weather-components/AreaWeatherPanel';

type DetailTab = 'Condition' | 'Inspection' | 'Maintenance' | 'Records';

export function BridgePage({
  asset,
  state,
  risk,
  weather,
  initialPartId,
  onBackToOverview,
  onRunScenario,
  onOpenFieldWork,
  onSelectAsset,
}: {
  asset: AssetDefinition;
  state: AssetDemoState;
  risk: BridgeRiskResult;
  weather: BridgeWeatherStatus;
  initialPartId?: string;
  onBackToOverview: () => void;
  onRunScenario: () => void;
  onOpenFieldWork: () => void;
  onSelectAsset: (assetId: AssetId) => void;
}) {
  const [activeTab, setActiveTab] = useState<DetailTab>('Condition');
  const [selectedPartId, setSelectedPartId] = useState(
    initialPartId ?? (state.scenario === 'active' ? asset.scenarioPartId : asset.parts[0].id),
  );
  const [recordFilter, setRecordFilter] = useState<'All records' | 'Public reference' | 'Demo data'>('All records');
  const [downloadMessage, setDownloadMessage] = useState('');
  const selectedPart = getAssetPart(asset, selectedPartId);
  const watchPartId = state.scenario === 'active' ? asset.scenarioPartId : null;
  const typeLabel = ASSET_TYPE_LABELS[asset.type];
  const inspectionTabLabel = asset.type === 'bridge' ? 'Inspection & NDT' : 'Inspection & Tests';

  const records = useMemo(() => {
    const milestoneRecords: DemoRecord[] = asset.milestones.map((milestone) => ({
      id: `${asset.id}-${milestone.date}-${milestone.title}`,
      assetId: asset.id,
      source: asset.isDemoAsset ? 'Demo data' : 'Public reference',
      category: 'Milestone',
      title: milestone.title,
      detail: milestone.sourceId
        ? `Source: ${asset.sources.find((source) => source.id === milestone.sourceId)?.title ?? 'Public source'}`
        : 'Illustrative demo milestone',
      occurredAt: parseMilestoneDate(milestone.date),
      actor: asset.isDemoAsset ? 'Demo data' : 'Public reference',
      role: asset.isDemoAsset ? 'simulation' : 'public',
    }));
    return [...milestoneRecords, ...state.records]
      .filter((record) => recordFilter === 'All records' || record.source === recordFilter)
      .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
  }, [asset, recordFilter, state.records]);

  function downloadRecords() {
    try {
      const rows = [
        ['Asset', 'Type', 'Source', 'Category', 'Date', 'Title', 'Details', 'Role', 'Actor'],
        ...records.map((record) => [
          asset.shortName,
          typeLabel,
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
      anchor.download = `${asset.id}-records.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      setDownloadMessage('CSV download started.');
    } catch (error) {
      setDownloadMessage(error instanceof Error ? `CSV export failed: ${error.message}` : 'CSV export failed.');
    }
  }

  return (
    <div className="page-content bridge-page">
      <div className="detail-back-row">
        <button type="button" className="button button--quiet" onClick={onBackToOverview}>
          <ArrowLeft size={14} /> Back to Overview
        </button>
        <div className="asset-card-badges">
          <span className="asset-type-chip">{typeLabel}</span>
          {asset.isDemoAsset && <span className="source-chip source-chip--demo">DEMO ASSET</span>}
        </div>
      </div>

      <div className="page-heading page-heading--bridge">
        <div>
          <div className="eyebrow">
            {asset.isDemoAsset
              ? `${typeLabel.toUpperCase()} PROFILE · DEMO`
              : `${typeLabel.toUpperCase()} PROFILE · PUBLIC REFERENCE`}
          </div>
          <h1>{asset.shortName}</h1>
          <p>{asset.route}</p>
        </div>
        <label className="bridge-picker">
          <span>Asset</span>
          <select
            aria-label="Select asset"
            value={asset.id}
            onChange={(event) => onSelectAsset(event.currentTarget.value as AssetId)}
          >
            {assets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.shortName} ({ASSET_TYPE_LABELS[item.type]}{item.isDemoAsset ? ' · DEMO' : ''})
              </option>
            ))}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </label>
      </div>

      <div className="demo-disclaimer">{asset.disclaimer}</div>

      {state.scenario !== 'idle' && (
        <div className="simulation-banner" role="status">
          <span className="simulation-icon"><Gauge size={17} /></span>
          <span>
            <strong>Simulation</strong>
            {state.scenario === 'active'
              ? ` · ${asset.scenarioName} is active; demo score is elevated.`
              : ' · Engineer verification complete; score has returned to the normal demo profile.'}
          </span>
          <span className="source-chip source-chip--simulation">DEMO ONLY</span>
        </div>
      )}

      <nav className="bridge-tabs" aria-label={`${asset.shortName} sections`}>
        {([
          { id: 'Condition', label: 'Condition' },
          { id: 'Inspection', label: inspectionTabLabel },
          { id: 'Maintenance', label: 'Maintenance' },
          { id: 'Records', label: 'Records' },
        ] as const).map((tab) => (
          <button
            type="button"
            key={tab.id}
            className={activeTab === tab.id ? 'is-active' : ''}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === 'Condition' && (
        <ConditionTab
          asset={asset}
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
      {activeTab === 'Inspection' && (
        <InspectionTab asset={asset} activeScenario={state.scenario === 'active'} />
      )}
      {activeTab === 'Maintenance' && (
        <MaintenanceTab asset={asset} workOrders={state.workOrders} onOpenFieldWork={onOpenFieldWork} />
      )}
      {activeTab === 'Records' && (
        <RecordsTab
          asset={asset}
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
  asset,
  state,
  risk,
  weather,
  selectedPartId,
  selectedPart,
  watchPartId,
  onSelectPart,
  onRunScenario,
}: {
  asset: AssetDefinition;
  state: AssetDemoState;
  risk: BridgeRiskResult;
  weather: BridgeWeatherStatus;
  selectedPartId: string;
  selectedPart: ReturnType<typeof getAssetPart>;
  watchPartId: string | null;
  onSelectPart: (partId: string) => void;
  onRunScenario: () => void;
}) {
  const weightSummary = asset.type === 'road'
    ? 'Weights: 40% pavement & surface tests · 25% visual · 15% traffic · 10% drainage/moisture · 10% age / resurfacing.'
    : asset.type === 'drainage'
      ? 'Weights: 40% flow & structural checks · 25% visual lining/blockage · 15% catchment load · 10% monsoon/tidal · 10% age / desilting.'
      : 'Weights: 40% NDT · 25% visual · 15% traffic · 10% water · 10% age / repairs. Proposal awaiting expert review.';

  return (
    <>
      <section className="condition-hero">
        <div className="condition-schematic">
          <div className="schematic-heading">
            <span>{ASSET_TYPE_LABELS[asset.type].toUpperCase()} OVERVIEW</span>
            <span className="source-chip source-chip--demo">DEMO CONDITION</span>
          </div>
          <BridgeSchematic
            asset={asset}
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
          <p className="weight-note">{weightSummary}</p>
        </article>
      </section>

      <AreaWeatherPanel asset={asset} weather={weather} />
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

function InspectionTab({
  asset,
  activeScenario,
}: {
  asset: AssetDefinition;
  activeScenario: boolean;
}) {
  const [partFilter, setPartFilter] = useState('All components');
  const parts = [...new Set(asset.ndtExamples.map((example) => example.partName))];
  const examples = asset.ndtExamples.filter((example) => (
    (partFilter === 'All components' || example.partName === partFilter)
    && (!activeScenario || example.partId !== asset.scenarioPartId)
  ));
  const scenarioRow = activeScenario
    ? {
      partId: asset.scenarioPartId,
      partName: asset.parts.find((part) => part.id === asset.scenarioPartId)?.name ?? 'Affected component',
      test: asset.scenarioTestLabel,
      reading: asset.scenarioReadingLabel,
      meaning: asset.scenarioFinding,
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
          <span className="eyebrow">TEST METHODS MATCHED TO ASSET TYPE</span>
          <h2>{asset.type === 'bridge' ? 'Inspection & NDT' : 'Inspection & Tests'}</h2>
          <p>Every reading below is demo data, not an actual field inspection.</p>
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
                const finding = activeScenario && example.partId === asset.scenarioPartId;
                const result = finding ? 'Watch' : example.result;
                return (
                  <tr key={`${example.partId}-${example.test}-${index}`}>
                    <td>{example.partName}</td>
                    <td>{example.test}</td>
                    <td className="tabular">{finding && example.test !== scenarioRow?.test ? 'Illustrative only' : example.reading}</td>
                    <td>{example.meaning}</td>
                    <td>{'standard' in example && example.standard ? example.standard : '—'}</td>
                    <td>{example.date}</td>
                    <td><span className={`result-pill result-pill--${result.toLowerCase()}`}>{result}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="table-note">
          {asset.type === 'bridge'
            ? 'Rebound hammer is shown only for concrete. Select material-specific methods with a qualified inspection agency.'
            : 'Inspection methods are illustrative for this asset type. Confirm test scope with a qualified engineer.'}
        </p>
      </article>
    </div>
  );
}

function MaintenanceTab({
  asset,
  workOrders,
  onOpenFieldWork,
}: {
  asset: AssetDefinition;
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
          {asset.schedule.map((item) => (
            <li key={item.task}>
              <CalendarDays size={16} aria-hidden="true" />
              <div><strong>{item.task}</strong><span>{item.when}</span></div>
              <time>{item.date}</time>
            </li>
          ))}
        </ol>
        <p className="table-note">Dates are editable demo planning examples, not dates issued by the asset owner.</p>
      </article>
    </div>
  );
}

function RecordsTab({
  asset,
  records,
  recordFilter,
  setRecordFilter,
  downloadRecords,
  downloadMessage,
}: {
  asset: AssetDefinition;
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
          <p>Public references and demo operations are visually separated.</p>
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
            <div>
              <span className="eyebrow">SPECIFICATIONS & FACTS</span>
              <h3>{asset.isDemoAsset ? 'Demo asset profile' : 'Public references'}</h3>
            </div>
            {asset.sources[0] ? (
              <a className="source-chip source-chip--public" href={asset.sources[0].url} target="_blank" rel="noreferrer">
                Main reference <ArrowUpRight size={12} />
              </a>
            ) : (
              <span className="source-chip source-chip--demo">DEMO DATA</span>
            )}
          </div>
          <dl className="public-facts">
            {asset.facts.map((fact) => {
              const source = fact.sourceId ? asset.sources.find((item) => item.id === fact.sourceId) : undefined;
              return (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}{fact.note && <small>{fact.note}</small>}</dd>
                  {source && <a href={source.url} target="_blank" rel="noreferrer" aria-label={`Source for ${fact.label}`}>Source <ArrowUpRight size={10} /></a>}
                </div>
              );
            })}
          </dl>
          {asset.sources.length > 0 && (
            <div className="source-list">
              {asset.sources.map((source) => (
                <a key={source.id} href={source.url} target="_blank" rel="noreferrer">
                  <span>{source.type}</span>{source.title}<ArrowUpRight size={12} />
                </a>
              ))}
            </div>
          )}
        </article>

        <article className="panel timeline-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">TIMELINE</span><h3>Milestones & activity</h3></div>
            <span className="source-chip source-chip--demo">{asset.isDemoAsset ? 'DEMO' : 'PUBLIC + DEMO'}</span>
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
