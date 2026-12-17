import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SampleAsset } from '../data/sampleAssets';
import type { IssueRecord, RecommendationRecord } from '../data/sampleWorkflow';
import type { WorkOrderRecord } from '../domain/workflow';

function getMonthlyIssueSummary(issues: IssueRecord[]) {
  const counts = new Map<string, number>();
  for (const issue of issues) {
    const month = issue.reportedAt.slice(0, 7);
    counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(-6)
    .map(([month, count]) => ({
      month: new Intl.DateTimeFormat('en', { month: 'short', year: '2-digit' })
        .format(new Date(`${month}-01T00:00:00.000Z`)),
      reports: count,
    }));
}

async function exportSampleReport(
  assets: SampleAsset[],
  issues: IssueRecord[],
  recommendations: RecommendationRecord[],
  workOrders: WorkOrderRecord[],
) {
  const { jsPDF } = await import('jspdf');
  const document = new jsPDF();
  const monthly = getMonthlyIssueSummary(issues);
  const highRiskAssets = assets.filter((asset) => asset.risk.band === 'High').length;
  const lines = [
    'INFRA-SIGHT - Sample data report',
    `Generated: ${new Date().toISOString().slice(0, 10)}`,
    'All values below are synthetic examples, not customer or live organization records.',
    '',
    `Road and drainage assets: ${assets.length}`,
    `High-risk sample assets: ${highRiskAssets}`,
    `Open sample issues: ${issues.filter((issue) => issue.status !== 'closed').length}`,
    `Pending recommendations: ${recommendations.filter((item) => item.status === 'pending').length}`,
    `Closed sample work orders: ${workOrders.filter((item) => item.status === 'closed').length}`,
    '',
    'Monthly issue report counts:',
    ...monthly.map((month) => `${month.month}: ${month.reports} sample reports`),
    '',
    'Recent sample issues:',
    ...issues.slice(0, 20).map((issue) => `${issue.id} | ${issue.type.replaceAll('_', ' ')} | ${issue.status} | ${issue.reportedAt.slice(0, 10)}`),
    '',
    'Rule-based scoring only. No trained AI model or live data is included.',
  ];

  let y = 16;
  for (const line of lines) {
    if (y > 278) {
      document.addPage();
      y = 16;
    }
    document.text(line.slice(0, 110), 14, y);
    y += line ? 7 : 4;
  }
  document.save('infrasight-sample-monthly-report.pdf');
}

export function ReportsPage({
  assets,
  issues,
  recommendations,
  workOrders,
}: {
  assets: SampleAsset[];
  issues: IssueRecord[];
  recommendations: RecommendationRecord[];
  workOrders: WorkOrderRecord[];
}) {
  const monthly = getMonthlyIssueSummary(issues);
  const highRiskAssets = assets.filter((asset) => asset.risk.band === 'High').length;
  const openIssues = issues.filter((issue) => issue.status !== 'closed').length;
  const pendingRecommendations = recommendations.filter((item) => item.status === 'pending').length;
  const closedOrders = workOrders.filter((order) => order.status === 'closed').length;
  const empty = assets.length === 0 && issues.length === 0 && workOrders.length === 0;
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [exportSuccess, setExportSuccess] = useState('');

  async function handleExport() {
    setExporting(true);
    setExportError('');
    setExportSuccess('');
    try {
      await exportSampleReport(assets, issues, recommendations, workOrders);
      setExportSuccess('Sample PDF export started.');
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      setExportError(`PDF export failed: ${error.message}`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="reports-page">
      <div className="sample-note" role="note">Sample data · The report is generated from synthetic browser-session records.</div>
      <section className="card report-summary" aria-labelledby="report-summary-heading">
        <div className="panel-heading">
          <div>
            <h2 id="report-summary-heading">Monthly maintenance summary</h2>
            <p>Example reporting period · grouped by issue report month</p>
          </div>
          <button
            type="button"
            className="button-primary"
            disabled={empty || exporting}
            onClick={() => { void handleExport(); }}
          >
            {exporting ? 'Preparing PDF…' : 'Export sample PDF'}
          </button>
        </div>
        {exportError && <p className="public-error" role="alert">{exportError}</p>}
        {exportSuccess && <p className="public-success" role="status">{exportSuccess}</p>}
        {empty ? (
          <div className="empty-panel report-empty">
            <div><h3>No sample records to report</h3><p>Sample records will appear here when available.</p></div>
          </div>
        ) : (
          <>
            <div className="report-metrics">
              <article><span>Road and drainage assets</span><strong>{assets.length}</strong></article>
              <article><span>High-risk assets</span><strong>{highRiskAssets}</strong></article>
              <article><span>Open issues</span><strong>{openIssues}</strong></article>
              <article><span>Pending recommendations</span><strong>{pendingRecommendations}</strong></article>
              <article><span>Closed work orders</span><strong>{closedOrders}</strong></article>
            </div>
            <section className="report-chart" aria-labelledby="monthly-chart-heading">
              <div className="panel-heading">
                <div><h3 id="monthly-chart-heading">Issue reports by month</h3><p>Sample records only</p></div>
              </div>
              <div className="report-chart-area" role="img" aria-label="Bar chart showing sample issue reports by month">
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={monthly} margin={{ top: 8, right: 12, bottom: 4, left: -18 }}>
                    <CartesianGrid stroke="#e6e1f0" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: '#596176', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#596176', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="reports" name="Sample reports" fill="#587d9e" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <div className="report-data-tables">
              <section className="report-table-section" aria-labelledby="report-issues-heading">
                <h3 id="report-issues-heading">Recent issues</h3>
                {issues.length === 0 ? <p className="empty-inline">No issues in this sample period.</p> : (
                  <div className="table-scroll">
                    <table className="asset-table">
                      <thead><tr><th>Issue</th><th>Type</th><th>Status</th><th>Reported</th></tr></thead>
                      <tbody>{issues.slice(0, 8).map((issue) => (
                        <tr key={issue.id}>
                          <td>{issue.id}</td>
                          <td>{issue.type.replaceAll('_', ' ')}</td>
                          <td>{issue.status.replaceAll('_', ' ')}</td>
                          <td>{issue.reportedAt.slice(0, 10)}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </section>
              <section className="report-table-section" aria-labelledby="report-workorders-heading">
                <h3 id="report-workorders-heading">Work order status</h3>
                <ul className="report-status-list">
                  {(['approved', 'assigned', 'in_progress', 'proof_submitted', 'closed'] as const).map((status) => (
                    <li key={status}><span>{status.replaceAll('_', ' ')}</span><strong>{workOrders.filter((order) => order.status === status).length}</strong></li>
                  ))}
                </ul>
              </section>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
