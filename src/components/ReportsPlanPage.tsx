import { useState } from 'react';
import { ArrowDownToLine, FileText, Info } from 'lucide-react';
import { ASSET_TYPE_LABELS, assets, type AssetDefinition, type AssetId } from '../data/assets';
import type { AssetDemoState, EstimateLine } from '../domain/demoState';
import type { BridgeRiskResult } from '../domain/bridgeRisk';
import type { BridgeWeatherStatus } from '../hooks/useBridgeWeather';

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function ReportsPlanPage({
  asset,
  demoState,
  risk,
  weather,
  estimates,
  onSelectAsset,
  onEstimateChange,
}: {
  asset: AssetDefinition;
  demoState: AssetDemoState;
  risk: BridgeRiskResult;
  weather: BridgeWeatherStatus;
  estimates: EstimateLine[];
  onSelectAsset: (assetId: AssetId) => void;
  onEstimateChange: (lineId: string, field: 'quantity' | 'rate', value: number) => void;
}) {
  const [month, setMonth] = useState(currentMonth);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');
  const openCount = demoState.workOrders.filter((order) => order.status !== 'closed').length;
  const closedCount = demoState.workOrders.filter((order) => order.status === 'closed').length;
  const monthRecords = demoState.records.filter((record) => record.occurredAt.slice(0, 7) === month);
  const total = estimates.reduce((sum, line) => sum + line.quantity * line.rate, 0);
  const typeLabel = ASSET_TYPE_LABELS[asset.type];

  async function exportMonthlyReport() {
    setExporting(true);
    setExportMessage('');
    try {
      const { jsPDF } = await import('jspdf');
      const document = new jsPDF();
      const reading = weather.reading;
      const lines = [
        `INFRA-SIGHT | DEMO MONTHLY ${typeLabel.toUpperCase()} REPORT`,
        `Asset: ${asset.shortName} (${typeLabel}${asset.isDemoAsset ? ' · DEMO' : ''})`,
        `Location: ${asset.route}`,
        `Period: ${month}`,
        `Generated: ${new Date().toISOString().slice(0, 10)}`,
        asset.disclaimer,
        '',
        `Risk score: ${risk.score}/100 · ${risk.band} (demo data)`,
        'Why this score:',
        ...risk.factors.map((factor) => `${factor.label}: risk ${factor.risk} x ${factor.weight}% = ${factor.points.toFixed(1)} points`),
        '',
        'Area weather (Open-Meteo):',
        reading === null
          ? 'Weather unavailable; no live or saved reading is shown.'
          : `${weather.source} · ${reading.temperature.toFixed(1)} C · wind ${reading.windSpeed.toFixed(0)} km/h · gusts ${reading.windGusts.toFixed(0)} km/h · rain ${reading.rainPast24Hours.toFixed(1)} mm / past 24 h`,
        '',
        'Inspection examples (demo data only):',
        ...asset.ndtExamples.slice(0, 8).map((test) => `${test.partName} | ${test.test} | ${test.reading} | ${test.result} | ${test.date}`),
        '',
        `Open work orders: ${openCount}`,
        `Closed work orders: ${closedCount}`,
        `Recorded demo actions in ${month}: ${monthRecords.length}`,
        ...monthRecords.map((record) => `${record.occurredAt.slice(0, 10)} | ${record.actor} (${record.role}) | ${record.title}`),
        '',
        `Planning estimate total (not a quote): Rs ${formatAmount(total)}`,
        'Decision support only; a qualified engineer makes the final call.',
      ];

      let y = 16;
      for (const line of lines) {
        const wrapped = document.splitTextToSize(line || ' ', 180);
        if (y + wrapped.length * 5 > 280) {
          document.addPage();
          y = 16;
        }
        document.text(wrapped, 14, y);
        y += wrapped.length * 5 + (line ? 2 : 3);
      }
      document.save(`${asset.id}-${month}-demo-report.pdf`);
      setExportMessage('Monthly PDF downloaded.');
    } catch (error) {
      setExportMessage(error instanceof Error ? `PDF export failed: ${error.message}` : 'PDF export failed.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="page-content reports-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">REPORTING · BUDGETING</div>
          <h1>Reports & Plan</h1>
          <p>Monthly decision-support summary and an editable planning estimate for bridges, roads, and drainage.</p>
        </div>
        <label className="bridge-picker">
          <span>Asset</span>
          <select value={asset.id} onChange={(event) => onSelectAsset(event.currentTarget.value as AssetId)}>
            {assets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.shortName} ({ASSET_TYPE_LABELS[item.type]}{item.isDemoAsset ? ' · DEMO' : ''})
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="demo-disclaimer">{asset.disclaimer}</div>

      <div className="reports-grid">
        <section className="panel monthly-report-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">MONTHLY REPORT · {typeLabel.toUpperCase()}</span>
              <h2>{asset.shortName}</h2>
            </div>
            <span className="source-chip source-chip--demo">{asset.isDemoAsset ? 'DEMO ASSET' : 'DEMO DATA'}</span>
          </div>
          <div className="report-controls">
            <label>
              Report month
              <input type="month" value={month} onChange={(event) => setMonth(event.currentTarget.value || currentMonth())} />
            </label>
            <button type="button" className="button button--primary" disabled={exporting} onClick={() => { void exportMonthlyReport(); }}>
              <ArrowDownToLine size={14} /> {exporting ? 'Preparing PDF…' : 'Download monthly PDF'}
            </button>
          </div>
          {exportMessage && <p className="inline-feedback" role="status">{exportMessage}</p>}

          <div className="report-score-summary">
            <div><span>DEMO RISK SCORE</span><strong>{risk.score}<small>/100</small></strong></div>
            <span className={`risk-pill risk-pill--${risk.band.toLowerCase()}`}><i /> {risk.band} risk</span>
          </div>
          <div className="report-summary-grid">
            <div><span>Open work orders</span><strong>{openCount}</strong></div>
            <div><span>Closed work orders</span><strong>{closedCount}</strong></div>
            <div><span>Demo actions this month</span><strong>{monthRecords.length}</strong></div>
            <div>
              <span>Weather sample</span>
              <strong>{weather.reading === null ? 'Unavailable' : `${weather.reading.temperature.toFixed(1)}°C · ${weather.source}`}</strong>
            </div>
          </div>
          <div className="report-reasons">
            <h3>Score reasons</h3>
            {risk.factors.map((factor) => (
              <div key={factor.label}>
                <span>{factor.label} · {factor.risk} × {factor.weight}%</span>
                <strong>{factor.points.toFixed(1)} points</strong>
              </div>
            ))}
          </div>
          <p className="pdf-note"><FileText size={14} /> The PDF includes area weather, inspection examples, score breakdown, and open/closed work. Currency in PDFs uses “Rs”.</p>
        </section>

        <section className="panel responsibility-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">WHO · WHEN · HOW</span><h2>Decision workflow</h2></div>
            <span className="source-chip source-chip--demo">PROPOSED</span>
          </div>
          <div className="responsibility-table">
            <div className="responsibility-row responsibility-row--head"><span>Role</span><span>When</span><span>How</span></div>
            <div className="responsibility-row"><strong>Field Officer</strong><span>At site visit</span><span>Record condition, component, note, and photo.</span></div>
            <div className="responsibility-row"><strong>Inspection agency</strong><span>After field record</span><span>Run asset-appropriate tests and submit readings.</span></div>
            <div className="responsibility-row"><strong>Engineer</strong><span>After test / proof submission</span><span>Verify evidence, set technical action, or return for correction.</span></div>
            <div className="responsibility-row"><strong>Manager</strong><span>After engineer verification</span><span>Set priority, check due dates, and close verified work.</span></div>
          </div>
        </section>

        <section className="panel estimate-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">PLANNING ONLY · NOT A QUOTE</span>
              <h2>Cost estimator ({typeLabel})</h2>
            </div>
            <strong className="estimate-total">Rs {formatAmount(total)}</strong>
          </div>
          <p className="panel-intro">Edit quantities and rates. Starting rates marked “Assumption” are examples; other rates start at Rs 0.</p>
          <div className="table-scroll">
            <table className="data-table estimate-table">
              <thead><tr><th>Item</th><th>Quantity</th><th>Rate (Rs)</th><th>Subtotal</th></tr></thead>
              <tbody>
                {estimates.map((line) => (
                  <tr key={line.id}>
                    <td>{line.label}<small>{line.unit} · {line.rateType === 'assumption' ? 'Assumption' : 'User-entered rate'}</small></td>
                    <td>
                      <label className="sr-only" htmlFor={`${asset.id}-${line.id}-quantity`}>{line.label} quantity</label>
                      <input
                        id={`${asset.id}-${line.id}-quantity`}
                        type="number"
                        min="0"
                        step="1"
                        value={line.quantity}
                        onChange={(event) => onEstimateChange(line.id, 'quantity', Math.max(0, Number(event.currentTarget.value) || 0))}
                      />
                    </td>
                    <td>
                      <label className="sr-only" htmlFor={`${asset.id}-${line.id}-rate`}>{line.label} rate in rupees</label>
                      <input
                        id={`${asset.id}-${line.id}-rate`}
                        type="number"
                        min="0"
                        step="1"
                        value={line.rate}
                        onChange={(event) => onEstimateChange(line.id, 'rate', Math.max(0, Number(event.currentTarget.value) || 0))}
                      />
                    </td>
                    <td className="tabular">Rs {formatAmount(line.quantity * line.rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="quote-warning">
            <Info size={15} />
            {asset.type === 'bridge'
              ? 'Large sea links and cable-stayed bridges need vendor quotes and bridge-specific scopes.'
              : `Road and drainage works require site-specific BOQs and contractor quotes before budgeting.`}
          </div>
        </section>
      </div>
    </div>
  );
}

function formatAmount(value: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value);
}
