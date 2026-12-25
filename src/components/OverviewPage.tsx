import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, ClipboardCheck, MapPin } from 'lucide-react';
import { ASSET_TYPE_LABELS, type AssetDefinition, type AssetId, type AssetType } from '../data/assets';
import type { AssetDemoState, DemoState } from '../domain/demoState';
import type { BridgeRiskResult } from '../domain/bridgeRisk';
import type { BridgeWeatherStatus } from '../hooks/useBridgeWeather';
import { BridgeMap } from './BridgeMap';
import { BridgeSchematic } from './BridgeSchematic';

type AssetFilter = 'all' | AssetType;

const filterOptions: { value: AssetFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'bridge', label: 'Bridges' },
  { value: 'road', label: 'Roads' },
  { value: 'drainage', label: 'Drainage' },
];

function formatWeather(status: BridgeWeatherStatus): string {
  if (status.reading === null) return status.loading ? 'Loading area weather' : 'Weather unavailable';
  return `${status.reading.temperature.toFixed(1)}°C · wind ${status.reading.windSpeed.toFixed(0)} km/h`;
}

function openWorkCount(state: AssetDemoState): number {
  return state.workOrders.filter((order) => order.status !== 'closed').length;
}

export function OverviewPage({
  assets,
  demoState,
  risks,
  weather,
  onOpenAsset,
  onRunScenario,
}: {
  assets: AssetDefinition[];
  demoState: DemoState;
  risks: Record<AssetId, BridgeRiskResult>;
  weather: Record<AssetId, BridgeWeatherStatus>;
  onOpenAsset: (asset: AssetDefinition, partId?: string) => void;
  onRunScenario: (asset: AssetDefinition) => void;
}) {
  const [typeFilter, setTypeFilter] = useState<AssetFilter>('all');

  const sortedAssets = useMemo(() => {
    return [...assets]
      .filter((asset) => typeFilter === 'all' || asset.type === typeFilter)
      .sort((a, b) => risks[b.id].score - risks[a.id].score || a.shortName.localeCompare(b.shortName));
  }, [assets, risks, typeFilter]);

  const attentionItems = assets.flatMap((asset) => {
    const state = demoState.assets[asset.id];
    const reading = weather[asset.id].reading;
    const items = state.workOrders
      .filter((order) => order.status !== 'closed')
      .map((order) => ({
        key: order.id,
        title: order.summary,
        description: `${asset.shortName} (${ASSET_TYPE_LABELS[asset.type]}${asset.isDemoAsset ? ' · DEMO' : ''}) · ${order.status.replaceAll('_', ' ')} · due ${order.dueDate}`,
        kind: order.priority === 'Urgent' ? 'urgent' : 'demo',
        asset,
      }));

    if (reading !== null && reading.rainPast24Hours >= 64.5) {
      items.unshift({
        key: `${asset.id}-rain-alert`,
        title: 'Post-rain inspection recommended',
        description: `${asset.shortName} area · ${reading.rainPast24Hours.toFixed(1)} mm in the past 24 hours`,
        kind: 'urgent',
        asset,
      });
    }
    if (reading !== null && reading.windGusts >= 50) {
      items.unshift({
        key: `${asset.id}-wind-alert`,
        title: 'Wind watch',
        description: `${asset.shortName} area · gusts ${reading.windGusts.toFixed(0)} km/h`,
        kind: 'urgent',
        asset,
      });
    }
    return items;
  });

  const sortedAttention = [...attentionItems].sort((a, b) => (
    a.kind === b.kind ? a.title.localeCompare(b.title) : a.kind === 'urgent' ? -1 : 1
  ));
  const needsAttention = sortedAttention.length > 0
    ? sortedAttention.slice(0, 6)
    : assets.map((asset) => ({
      key: `${asset.id}-inspection-plan`,
      title: 'Upcoming demo inspection',
      description: `${asset.shortName} · ${asset.nextInspection}`,
      kind: 'demo' as const,
      asset,
    }));

  return (
    <div className="page-content overview-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">OVERVIEW · SORTED BY RISK SCORE</div>
          <h1>Infrastructure assets. One clear view.</h1>
          <p>Bridges, roads, and drainage assets ranked by risk score with live area weather and next actions.</p>
        </div>
        <span className="source-chip source-chip--demo">DEMO CONDITION DATA</span>
      </div>

      <div className="demo-disclaimer">
        Public references apply only to Atal Setu and Sudarshan Setu. Sample roads, sample drains, and all inspection or maintenance records are simulated DEMO data.
      </div>

      <div className="overview-filter-bar" role="group" aria-label="Filter assets by type">
        <div className="overview-filter-pills">
          {filterOptions.map((option) => {
            const count = option.value === 'all'
              ? assets.length
              : assets.filter((asset) => asset.type === option.value).length;
            return (
              <button
                type="button"
                key={option.value}
                className={`filter-pill${typeFilter === option.value ? ' is-active' : ''}`}
                aria-pressed={typeFilter === option.value}
                onClick={() => setTypeFilter(option.value)}
              >
                {option.label} <span>{count}</span>
              </button>
            );
          })}
        </div>
        <span className="overview-sort-note">Sorted highest risk first</span>
      </div>

      <section className="overview-bridge-grid" aria-label="Asset summaries">
        {sortedAssets.map((asset) => {
          const risk = risks[asset.id];
          const state = demoState.assets[asset.id];
          const firstSource = asset.sources[0];
          const typeLabel = ASSET_TYPE_LABELS[asset.type];
          return (
            <article className="bridge-summary-card" key={asset.id}>
              <div className="bridge-card-top">
                <div>
                  <div className="asset-card-badges">
                    <span className="asset-type-chip">{typeLabel}</span>
                    {asset.isDemoAsset && <span className="source-chip source-chip--demo">DEMO</span>}
                  </div>
                  <span className="bridge-card-kicker"><MapPin size={13} /> {asset.route}</span>
                  <h2>{asset.shortName}</h2>
                </div>
                {firstSource ? (
                  <a className="source-chip source-chip--public" href={firstSource.url} target="_blank" rel="noreferrer">
                    Public reference <ArrowRight size={11} />
                  </a>
                ) : (
                  <span className="source-chip source-chip--demo">DEMO ASSET</span>
                )}
              </div>

              <div className="bridge-card-schematic">
                <BridgeSchematic
                  asset={asset}
                  selectedPartId=""
                  watchPartId={state.scenario === 'active' ? asset.scenarioPartId : null}
                  onSelect={(partId) => onOpenAsset(asset, partId)}
                  compact
                />
              </div>

              <div className="bridge-card-score">
                <div>
                  <span className="score-small-label">RISK SCORE</span>
                  <div className="score-small-value">{risk.score}<span>/100</span></div>
                </div>
                <span className={`risk-pill risk-pill--${risk.band.toLowerCase()}`}>
                  <i /> {risk.band} risk · Demo
                </span>
              </div>

              <div className="bridge-card-facts">
                <div>
                  <span>{asset.primarySpecLabel} <small>{asset.isDemoAsset ? 'Demo spec' : 'Public reference'}</small></span>
                  <strong>{asset.primarySpecValue}</strong>
                </div>
                <div>
                  <span>Area weather <small>{weather[asset.id].source === 'LIVE' ? 'Live' : weather[asset.id].source === 'SAVED' ? 'Saved' : 'Status'}</small></span>
                  <strong className={weather[asset.id].reading === null ? 'weather-unavailable' : ''}>
                    {formatWeather(weather[asset.id])}
                  </strong>
                </div>
                <div>
                  <span>Open work orders <small>Demo data</small></span>
                  <strong>{openWorkCount(state)}</strong>
                </div>
                <div>
                  <span>Next inspection <small>Demo plan</small></span>
                  <strong>{asset.nextInspection}</strong>
                </div>
              </div>

              {state.scenario !== 'idle' && (
                <div className="simulation-inline">
                  <span className="source-chip source-chip--simulation">SIMULATION</span>
                  <span>{state.scenario === 'active' ? asset.scenarioName : 'Finding verified · score returned to baseline'}</span>
                </div>
              )}

              <div className="bridge-card-actions">
                <button type="button" className="button button--primary" onClick={() => onOpenAsset(asset)}>
                  Open {typeLabel.toLowerCase()} <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  className="button button--quiet"
                  onClick={() => onRunScenario(asset)}
                  disabled={state.scenario !== 'idle'}
                >
                  {state.scenario === 'idle' ? 'Run demo scenario' : state.scenario === 'active' ? 'Scenario active' : 'Scenario verified'}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <section className="overview-lower-grid">
        <article className="panel map-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">LOCATION</span>
              <h2>Asset map</h2>
            </div>
            <span className="source-chip source-chip--public">Public + Demo locations</span>
          </div>
          <BridgeMap assets={sortedAssets} risks={risks} onOpen={onOpenAsset} />
          <p className="map-coordinates-note">
            Atal Setu and Sudarshan Setu use public reference locations; sample road and drainage points are illustrative DEMO locations.
          </p>
        </article>

        <article className="panel attention-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">LIVE QUEUE</span>
              <h2>Needs attention</h2>
            </div>
            <span className="attention-count">{attentionItems.length}</span>
          </div>
          <ul className="attention-list">
            {needsAttention.map((item) => (
              <li key={item.key}>
                <span className={`attention-mark attention-mark--${item.kind}`} />
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </div>
                <button
                  type="button"
                  aria-label={`Open ${item.asset.shortName}`}
                  onClick={() => onOpenAsset(item.asset)}
                >
                  <ArrowRight size={15} />
                </button>
              </li>
            ))}
          </ul>
          <div className="attention-footnote">
            <CalendarDays size={14} /> Inspection dates shown in demo plans are simulated.
          </div>
        </article>
      </section>
      <p className="overview-footnote"><ClipboardCheck size={14} /> Public bridge facts, live weather, and simulated condition records are kept separate.</p>
    </div>
  );
}
