import { ArrowRight, CalendarDays, ClipboardCheck, MapPin } from 'lucide-react';
import type { BridgeDefinition, BridgeId } from '../data/bridges';
import type { BridgeDemoState, DemoState } from '../domain/demoState';
import type { BridgeRiskResult } from '../domain/bridgeRisk';
import type { BridgeWeatherStatus } from '../hooks/useBridgeWeather';
import { BridgeMap } from './BridgeMap';
import { BridgeSchematic } from './BridgeSchematic';

function formatWeather(status: BridgeWeatherStatus): string {
  if (status.reading === null) return status.loading ? 'Loading area weather' : 'Weather unavailable';
  return `${status.reading.temperature.toFixed(1)}°C · wind ${status.reading.windSpeed.toFixed(0)} km/h`;
}

function openWorkCount(state: BridgeDemoState): number {
  return state.workOrders.filter((order) => order.status !== 'closed').length;
}

export function OverviewPage({
  bridges,
  demoState,
  risks,
  weather,
  onOpenBridge,
  onRunScenario,
}: {
  bridges: BridgeDefinition[];
  demoState: DemoState;
  risks: Record<BridgeId, BridgeRiskResult>;
  weather: Record<BridgeId, BridgeWeatherStatus>;
  onOpenBridge: (bridge: BridgeDefinition, partId?: string) => void;
  onRunScenario: (bridge: BridgeDefinition) => void;
}) {
  const attentionItems = bridges.flatMap((bridge) => {
    const state = demoState.bridges[bridge.id];
    const reading = weather[bridge.id].reading;
    const items = state.workOrders
      .filter((order) => order.status !== 'closed')
      .map((order) => ({
        key: order.id,
        title: order.summary,
        description: `${bridge.shortName} · ${order.status.replaceAll('_', ' ')} · due ${order.dueDate}`,
        kind: order.priority === 'Urgent' ? 'urgent' : 'demo',
        bridge,
      }));

    if (reading !== null && reading.rainPast24Hours >= 64.5) {
      items.unshift({
        key: `${bridge.id}-rain-alert`,
        title: 'Post-rain inspection recommended',
        description: `${bridge.shortName} area · ${reading.rainPast24Hours.toFixed(1)} mm in the past 24 hours`,
        kind: 'urgent',
        bridge,
      });
    }
    if (reading !== null && reading.windGusts >= 50) {
      items.unshift({
        key: `${bridge.id}-wind-alert`,
        title: 'Wind watch',
        description: `${bridge.shortName} area · gusts ${reading.windGusts.toFixed(0)} km/h`,
        kind: 'urgent',
        bridge,
      });
    }
    return items;
  });

  const sortedAttention = [...attentionItems].sort((a, b) => (
    a.kind === b.kind ? a.title.localeCompare(b.title) : a.kind === 'urgent' ? -1 : 1
  ));
  const needsAttention = sortedAttention.length > 0
    ? sortedAttention.slice(0, 4)
    : bridges.map((bridge) => ({
      key: `${bridge.id}-inspection-plan`,
      title: 'Upcoming demo inspection',
      description: `${bridge.shortName} · ${bridge.nextInspection}`,
      kind: 'demo' as const,
      bridge,
    }));

  return (
    <div className="page-content overview-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">OVERVIEW</div>
          <h1>Two bridges. One clear view.</h1>
          <p>Condition, live area weather, and the next actions for each structure.</p>
        </div>
        <span className="source-chip source-chip--demo">DEMO CONDITION DATA</span>
      </div>

      <div className="demo-disclaimer">
        Inspection and maintenance records are simulated for demonstration. Not issued by MMRDA or the Government of Gujarat.
      </div>

      <section className="overview-bridge-grid" aria-label="Bridge summaries">
        {bridges.map((bridge) => {
          const risk = risks[bridge.id];
          const state = demoState.bridges[bridge.id];
          const firstSource = bridge.sources[0];
          return (
            <article className="bridge-summary-card" key={bridge.id}>
              <div className="bridge-card-top">
                <div>
                  <span className="bridge-card-kicker"><MapPin size={13} /> {bridge.route}</span>
                  <h2>{bridge.shortName}</h2>
                </div>
                <a className="source-chip source-chip--public" href={firstSource.url} target="_blank" rel="noreferrer">
                  Public reference <ArrowRight size={11} />
                </a>
              </div>

              <div className="bridge-card-schematic">
                <BridgeSchematic
                  bridge={bridge}
                  selectedPartId=""
                  watchPartId={state.scenario === 'active' ? bridge.scenarioPartId : null}
                  onSelect={(partId) => onOpenBridge(bridge, partId)}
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
                  <span>Length <small>Public reference</small></span>
                  <strong>{bridge.length}</strong>
                </div>
                <div>
                  <span>Area weather <small>{weather[bridge.id].source === 'LIVE' ? 'Live' : weather[bridge.id].source === 'SAVED' ? 'Saved' : 'Status'}</small></span>
                  <strong className={weather[bridge.id].reading === null ? 'weather-unavailable' : ''}>
                    {formatWeather(weather[bridge.id])}
                  </strong>
                </div>
                <div>
                  <span>Open work orders <small>Demo data</small></span>
                  <strong>{openWorkCount(state)}</strong>
                </div>
                <div>
                  <span>Next inspection <small>Demo plan</small></span>
                  <strong>{bridge.nextInspection}</strong>
                </div>
              </div>

              {state.scenario !== 'idle' && (
                <div className="simulation-inline">
                  <span className="source-chip source-chip--simulation">SIMULATION</span>
                  <span>{state.scenario === 'active' ? bridge.scenarioName : 'Finding verified · score returned to baseline'}</span>
                </div>
              )}

              <div className="bridge-card-actions">
                <button type="button" className="button button--primary" onClick={() => onOpenBridge(bridge)}>
                  Open bridge <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  className="button button--quiet"
                  onClick={() => onRunScenario(bridge)}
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
              <h2>Bridge map</h2>
            </div>
            <span className="source-chip source-chip--public">Public locations</span>
          </div>
          <BridgeMap bridges={bridges} risks={risks} onOpen={onOpenBridge} />
          <p className="map-coordinates-note">
            Atal Setu weather point is approximate. Coordinates shown are for area estimates, not bridge sensors.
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
                  aria-label={`Open ${item.bridge.shortName}`}
                  onClick={() => onOpenBridge(item.bridge)}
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
