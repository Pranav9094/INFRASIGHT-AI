import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { SampleAsset } from '../data/sampleAssets';
import type { HistoryImportEntry } from '../domain/imports';
import { CsvImportError, parseAssetImport, parseHistoryImport } from '../domain/imports';
import type { WorkflowRole } from '../domain/workflow';

type ImportMode = 'assets' | 'history';

export function AdminPage({
  role,
  assets,
  organizationName,
  onSaveOrganizationName,
  onImportAssets,
  onImportHistory,
}: {
  role: WorkflowRole;
  assets: SampleAsset[];
  organizationName: string;
  onSaveOrganizationName: (name: string) => void;
  onImportAssets: (assets: SampleAsset[]) => void;
  onImportHistory: (entries: HistoryImportEntry[]) => void;
}) {
  const [name, setName] = useState(organizationName);
  const [savedMessage, setSavedMessage] = useState('');
  const [mode, setMode] = useState<ImportMode>('assets');
  const [assetPreview, setAssetPreview] = useState<SampleAsset[]>([]);
  const [historyPreview, setHistoryPreview] = useState<HistoryImportEntry[]>([]);
  const [importError, setImportError] = useState('');
  const [importMessage, setImportMessage] = useState('');

  if (role !== 'admin') {
    return (
      <section className="card empty-panel admin-access-message">
        <div><h2>Admin access required</h2><p>Only an organization Admin can manage settings and import sample records.</p></div>
      </section>
    );
  }

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const updatedName = name.trim();
    if (updatedName.length < 2 || updatedName.length > 120) {
      setSavedMessage('Organization name must contain 2 to 120 characters.');
      return;
    }
    onSaveOrganizationName(updatedName);
    setSavedMessage('Sample organization settings updated in this browser session only.');
  }

  async function previewCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setAssetPreview([]);
    setHistoryPreview([]);
    setImportError('');
    setImportMessage('');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') || file.size < 1 || file.size > 10 * 1024 * 1024) {
      setImportError('Choose a non-empty .csv file no larger than 10 MB.');
      return;
    }

    try {
      const contents = await file.text();
      if (mode === 'assets') {
        setAssetPreview(parseAssetImport(contents, assets));
      } else {
        setHistoryPreview(parseHistoryImport(contents, assets));
      }
    } catch (error) {
      if (error instanceof CsvImportError) {
        setImportError(error.message);
      } else if (error instanceof TypeError || error instanceof DOMException) {
        setImportError('The selected CSV file could not be read.');
      } else {
        throw error;
      }
    }
  }

  function applyImport() {
    if (mode === 'assets' && assetPreview.length > 0) {
      onImportAssets(assetPreview);
      setImportMessage(`${assetPreview.length} sample assets added to this browser session.`);
      setAssetPreview([]);
    } else if (mode === 'history' && historyPreview.length > 0) {
      onImportHistory(historyPreview);
      setImportMessage(`${historyPreview.length} sample history records added to this browser session.`);
      setHistoryPreview([]);
    }
    setImportError('');
  }

  const previewCount = mode === 'assets' ? assetPreview.length : historyPreview.length;

  return (
    <div className="admin-page">
      <p className="sample-note">Sample data · Settings and CSV imports are local to this browser session.</p>
      <section className="card admin-section" aria-labelledby="organization-settings-heading">
        <div className="panel-heading">
          <div><h2 id="organization-settings-heading">Organization settings</h2><p>Sample workspace label only.</p></div>
        </div>
        <form className="admin-settings-form" onSubmit={saveSettings}>
          <label htmlFor="sample-organization-name">Organization name</label>
          <input id="sample-organization-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} required />
          <button type="submit" className="button-primary">Save sample setting</button>
          {savedMessage && <p className="admin-inline-message" role="status">{savedMessage}</p>}
        </form>
      </section>

      <section className="card admin-section" aria-labelledby="role-access-heading">
        <div className="panel-heading">
          <div><h2 id="role-access-heading">Users and roles</h2><p>Role capabilities in the sample workspace.</p></div>
        </div>
        <div className="admin-role-grid">
          <article><strong>Admin</strong><p>Organization, users, settings and reports.</p></article>
          <article><strong>Engineer</strong><p>Review risk, decide recommendations, assign work and verify proof.</p></article>
          <article><strong>Field staff</strong><p>Report issues, update assigned work and submit photo proof.</p></article>
        </div>
        <p className="admin-footnote">Live user invitations and role updates require a configured organization and trusted account-provisioning process; this sample workspace does not change real accounts.</p>
      </section>

      <section className="card admin-section" aria-labelledby="pilot-inquiries-heading">
        <div className="panel-heading">
          <div><h2 id="pilot-inquiries-heading">Pilot enquiries</h2><p>Public requests are saved only when the configured API confirms them.</p></div>
        </div>
        <div className="admin-empty-note">
          <h3>No sample enquiries</h3>
          <p>The shared pilot-request inbox is not connected to this sample organization view.</p>
        </div>
      </section>

      <section className="card admin-section" aria-labelledby="csv-import-heading">
        <div className="panel-heading">
          <div><h2 id="csv-import-heading">CSV import preview</h2><p>Validate road and drainage assets or maintenance history before adding sample records.</p></div>
        </div>
        <div className="csv-import-body">
          <p className="admin-footnote">This preview accepts up to 5,000 rows and 10 MB per file. Imports are not uploaded or persisted.</p>
          <label className="csv-mode-label">
            Import type
            <select
              value={mode}
              onChange={(event) => {
                setMode(event.target.value as ImportMode);
                setAssetPreview([]);
                setHistoryPreview([]);
                setImportError('');
                setImportMessage('');
              }}
            >
              <option value="assets">Road and drainage assets</option>
              <option value="history">Maintenance history</option>
            </select>
          </label>
          <label className="csv-file-label">
            CSV file
            <input type="file" accept=".csv,text/csv" onChange={(event) => { void previewCsv(event); }} />
          </label>
          {mode === 'assets' && (
            <p className="csv-template">Required asset columns: asset_code, asset_type, name, zone, latitude, longitude.</p>
          )}
          {mode === 'history' && (
            <p className="csv-template">Required history columns: asset_code, performed_at, description. Optional: cost_inr.</p>
          )}
          {importError && <p className="public-error" role="alert">{importError}</p>}
          {importMessage && <p className="public-success" role="status">{importMessage}</p>}
          {previewCount > 0 && (
            <div className="csv-preview">
              <div className="csv-preview-heading"><strong>{previewCount} valid rows</strong><span>Review before applying.</span></div>
              {mode === 'assets' ? (
                <ul>
                  {assetPreview.slice(0, 5).map((asset) => <li key={asset.id}>{asset.id} · {asset.name} · {asset.type} · {asset.zone}</li>)}
                </ul>
              ) : (
                <ul>
                  {historyPreview.slice(0, 5).map((entry, index) => <li key={`${entry.assetId}-${index}`}>{entry.assetId} · {entry.date} · {entry.detail}</li>)}
                </ul>
              )}
              {previewCount > 5 && <span className="admin-footnote">Showing first 5 rows.</span>}
              <button type="button" className="button-primary" onClick={applyImport}>Add to sample workspace</button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
