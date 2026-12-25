import { useMemo, useState } from 'react';
import { History, RotateCcw, Search } from 'lucide-react';
import {
  ASSET_TYPE_LABELS,
  assets,
  getAsset,
  type AssetDefinition,
  type AssetId,
  type AssetType,
} from '../data/assets';
import type { MaintenanceHistoryRecord } from '../domain/demoState';

export function MaintenanceHistoryPage({
  records,
  onOpenAsset,
}: {
  records: MaintenanceHistoryRecord[];
  onOpenAsset: (asset: AssetDefinition) => void;
}) {
  const [typeFilter, setTypeFilter] = useState<'all' | AssetType>('all');
  const [assetFilter, setAssetFilter] = useState<'all' | AssetId>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');

  const availableAssets = useMemo(
    () => assets.filter((asset) => typeFilter === 'all' || asset.type === typeFilter),
    [typeFilter],
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...records]
      .filter((record) => {
        const asset = getAsset(record.assetId);
        if (typeFilter !== 'all' && asset.type !== typeFilter) return false;
        if (assetFilter !== 'all' && record.assetId !== assetFilter) return false;
        if (fromDate && record.date < fromDate) return false;
        if (toDate && record.date > toDate) return false;
        if (query) {
          const haystack = [
            asset.shortName,
            asset.name,
            ASSET_TYPE_LABELS[asset.type],
            record.workDone,
            record.status,
            record.workOrderId ?? '',
          ].join(' ').toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  }, [records, typeFilter, assetFilter, fromDate, toDate, search]);

  const hasActiveFilters = typeFilter !== 'all'
    || assetFilter !== 'all'
    || fromDate !== ''
    || toDate !== ''
    || search.trim() !== '';

  function clearFilters() {
    setTypeFilter('all');
    setAssetFilter('all');
    setFromDate('');
    setToDate('');
    setSearch('');
  }

  return (
    <div className="page-content history-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">MAINTENANCE HISTORY · DEMO LOG</div>
          <h1>Maintenance History</h1>
          <p>Completed and closed work across bridges, roads, and drainage. Closing a work order in Field Work adds it here automatically.</p>
        </div>
        <span className="source-chip source-chip--demo">DEMO DATA</span>
      </div>

      <div className="demo-disclaimer">
        Sample maintenance history records and closed work orders are simulated DEMO data for demonstration.
      </div>

      <section className="panel history-filters-panel" aria-label="Filter maintenance history">
        <div className="history-filters">
          <label className="filter-control">
            Asset type
            <select
              value={typeFilter}
              onChange={(event) => {
                const nextType = event.currentTarget.value as 'all' | AssetType;
                setTypeFilter(nextType);
                if (nextType !== 'all' && assetFilter !== 'all' && getAsset(assetFilter).type !== nextType) {
                  setAssetFilter('all');
                }
              }}
            >
              <option value="all">All types</option>
              <option value="bridge">Bridge</option>
              <option value="road">Road</option>
              <option value="drainage">Drainage</option>
            </select>
          </label>

          <label className="filter-control">
            Asset
            <select
              value={assetFilter}
              onChange={(event) => setAssetFilter(event.currentTarget.value as 'all' | AssetId)}
            >
              <option value="all">All assets</option>
              {availableAssets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.shortName} ({ASSET_TYPE_LABELS[asset.type]}{asset.isDemoAsset ? ' · DEMO' : ''})
                </option>
              ))}
            </select>
          </label>

          <label className="filter-control">
            From date
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.currentTarget.value)}
            />
          </label>

          <label className="filter-control">
            To date
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.currentTarget.value)}
            />
          </label>

          <label className="filter-control history-search-field">
            Search
            <span className="history-search-input">
              <Search size={14} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                placeholder="Search asset, work done, or status…"
              />
            </span>
          </label>
        </div>

        {hasActiveFilters && (
          <div className="history-filter-actions">
            <span>Showing {filteredRecords.length} of {records.length} records</span>
            <button type="button" className="button button--quiet" onClick={clearFilters}>
              <RotateCcw size={13} /> Clear filters
            </button>
          </div>
        )}
      </section>

      <article className="panel table-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">ASSET LOG</span>
            <h2>Recorded maintenance ({filteredRecords.length})</h2>
          </div>
          <span className="source-chip source-chip--demo">DEMO</span>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="history-empty" role="status">
            <History size={24} aria-hidden="true" />
            <strong>No maintenance history records found</strong>
            <p>
              {hasActiveFilters
                ? 'No records match your current filters or search query.'
                : 'Close a verified work order in Field Work to add it here automatically.'}
            </p>
            {hasActiveFilters && (
              <button type="button" className="button button--secondary" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Asset</th>
                  <th>Type</th>
                  <th>Work done</th>
                  <th>Status</th>
                  <th>Cost</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record) => {
                  const asset = getAsset(record.assetId);
                  return (
                    <tr key={record.id}>
                      <td className="tabular">{formatDate(record.date)}</td>
                      <td>
                        <button
                          type="button"
                          className="history-asset-link"
                          onClick={() => onOpenAsset(asset)}
                        >
                          {asset.shortName}
                        </button>
                      </td>
                      <td>
                        <span className="asset-type-chip">{ASSET_TYPE_LABELS[asset.type]}</span>
                      </td>
                      <td>
                        <div className="history-work-cell">
                          <span>{record.workDone}</span>
                          <span className="source-chip source-chip--demo">DEMO</span>
                          {record.workOrderId && <small>{record.workOrderId}</small>}
                        </div>
                      </td>
                      <td>
                        <span className="workflow-pill workflow-pill--closed">{record.status}</span>
                      </td>
                      <td className="tabular">
                        {record.cost !== null ? `Rs ${formatAmount(record.cost)}` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </div>
  );
}

function formatDate(value: string): string {
  const parsed = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(parsed);
}

function formatAmount(value: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value);
}
