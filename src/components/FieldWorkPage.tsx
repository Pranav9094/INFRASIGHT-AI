import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, Camera, Check, Clock3, ImagePlus, RotateCcw, UserRound } from 'lucide-react';
import {
  ASSET_TYPE_LABELS,
  assets,
  getAsset,
  type AssetDefinition,
  type AssetId,
  type AssetType,
} from '../data/assets';
import type { DemoState } from '../domain/demoState';
import type { FieldAction, FieldRole, FieldWorkOrder, StoredPhoto, WorkPriority, WorkSeverity } from '../domain/fieldWorkflow';
import { resizePhoto } from '../domain/photos';

const roleOptions: { value: FieldRole; label: string; actor: string; detail: string }[] = [
  { value: 'field_officer', label: 'Field Officer', actor: 'Field Officer A', detail: 'Report, start assigned work, and submit after-photo proof.' },
  { value: 'engineer', label: 'Engineer', actor: 'Engineer', detail: 'Assign reports, verify evidence, or return work with a reason.' },
  { value: 'manager', label: 'Manager', actor: 'Manager', detail: 'Set priority, review overdue work, and close verified orders.' },
];

const stages: { id: FieldWorkOrder['status']; label: string }[] = [
  { id: 'reported', label: 'Reported' },
  { id: 'assigned', label: 'Assigned' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'proof_submitted', label: 'Proof submitted' },
  { id: 'verified', label: 'Verified' },
  { id: 'closed', label: 'Closed' },
];

type WorkFilter = 'all' | `type:${AssetType}` | AssetId;

export function FieldWorkPage({
  demoState,
  activeRole,
  onRoleChange,
  onAction,
  onReport,
}: {
  demoState: DemoState;
  activeRole: FieldRole;
  onRoleChange: (role: FieldRole) => void;
  onAction: (workOrderId: string, action: FieldAction) => void;
  onReport: (
    assetId: AssetId,
    partId: string,
    severity: WorkSeverity,
    note: string,
    photo: StoredPhoto,
  ) => void;
}) {
  const [assetFilter, setAssetFilter] = useState<WorkFilter>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const role = roleOptions.find((option) => option.value === activeRole) ?? roleOptions[0];
  const orders = useMemo(() => Object.values(demoState.assets)
    .flatMap((state) => state.workOrders)
    .filter((order) => {
      if (assetFilter === 'all') return true;
      if (assetFilter.startsWith('type:')) {
        const targetType = assetFilter.slice(5) as AssetType;
        return getAsset(order.assetId).type === targetType;
      }
      return order.assetId === assetFilter;
    })
    .filter((order) => !overdueOnly || isOverdue(order))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [demoState, assetFilter, overdueOnly]);
  const overdueCount = Object.values(demoState.assets)
    .flatMap((state) => state.workOrders)
    .filter(isOverdue).length;

  return (
    <div className="page-content field-work-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">FIELD OFFICE · DEMO WORKFLOW</div>
          <h1>Field Work</h1>
          <p>Report an issue on any bridge, road, or drain, assign the work, submit photo proof, and verify before close-out.</p>
        </div>
        <span className="source-chip source-chip--demo">DEMO DATA</span>
      </div>
      <div className="demo-disclaimer">
        All field work orders, photos, and approvals are simulated for demonstration across bridges, roads, and drainage assets.
      </div>

      <section className="field-role-bar">
        <div className="field-role-intro">
          <span className="role-avatar"><UserRound size={17} /></span>
          <div><strong>Try a role</strong><span>Demo switch · not a login</span></div>
        </div>
        <div className="role-switch" role="group" aria-label="Choose demo role">
          {roleOptions.map((option) => (
            <button
              type="button"
              key={option.value}
              className={activeRole === option.value ? 'is-selected' : ''}
              aria-pressed={activeRole === option.value}
              onClick={() => onRoleChange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="role-description">{role.actor} · {role.detail}</p>
      </section>

      {activeRole === 'field_officer' && <IssueForm assets={assets} onReport={onReport} />}

      <section className="workboard-section">
        <div className="section-title-row">
          <div>
            <span className="eyebrow">WORK ORDER BOARD</span>
            <h2>Reported → Assigned → In progress → Proof submitted → Verified → Closed</h2>
          </div>
          <div className="board-filters">
            <label className="filter-control">
              Asset
              <select value={assetFilter} onChange={(event) => setAssetFilter(event.currentTarget.value as WorkFilter)}>
                <option value="all">All assets</option>
                <optgroup label="By type">
                  <option value="type:bridge">All bridges</option>
                  <option value="type:road">All roads (DEMO)</option>
                  <option value="type:drainage">All drainage (DEMO)</option>
                </optgroup>
                <optgroup label="Individual assets">
                  {assets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.shortName} ({ASSET_TYPE_LABELS[asset.type]}{asset.isDemoAsset ? ' · DEMO' : ''})
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            {activeRole === 'manager' && (
              <label className="checkbox-filter">
                <input type="checkbox" checked={overdueOnly} onChange={(event) => setOverdueOnly(event.currentTarget.checked)} />
                Overdue only <span className="overdue-count">{overdueCount}</span>
              </label>
            )}
          </div>
        </div>

        <div className="workboard" aria-label="Work order stages">
          {stages.map((stage) => {
            const stageOrders = orders.filter((order) => order.status === stage.id);
            return (
              <section className="work-lane" key={stage.id} aria-labelledby={`lane-${stage.id}`}>
                <div className="work-lane-heading">
                  <h3 id={`lane-${stage.id}`}>{stage.label}</h3>
                  <span>{stageOrders.length}</span>
                </div>
                <div className="work-lane-cards">
                  {stageOrders.length === 0 && (
                    <p className="lane-empty">No work at this stage.</p>
                  )}
                  {stageOrders.map((order) => (
                    <WorkOrderCard
                      key={order.id}
                      order={order}
                      role={activeRole}
                      onAction={onAction}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function IssueForm({
  assets: assetList,
  onReport,
}: {
  assets: AssetDefinition[];
  onReport: (
    assetId: AssetId,
    partId: string,
    severity: WorkSeverity,
    note: string,
    photo: StoredPhoto,
  ) => void;
}) {
  const [assetId, setAssetId] = useState<AssetId>(assetList[0].id);
  const [partId, setPartId] = useState(assetList[0].parts[0].id);
  const [severity, setSeverity] = useState<WorkSeverity>('Moderate');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<StoredPhoto | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [processing, setProcessing] = useState(false);
  const selectedAsset = getAsset(assetId);

  async function choosePhoto(file: File | null) {
    setError('');
    setSuccess('');
    setPhoto(null);
    if (file === null) return;
    setProcessing(true);
    try {
      setPhoto(await resizePhoto(file));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The selected photo could not be resized.');
    } finally {
      setProcessing(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!note.trim()) {
      setError('Add a short field note before reporting.');
      return;
    }
    if (photo === null) {
      setError('Choose an issue photo before reporting.');
      return;
    }
    onReport(assetId, partId, severity, note.trim(), photo);
    setNote('');
    setPhoto(null);
    setSuccess('Demo report added to the work board and asset records.');
  }

  return (
    <section className="panel issue-form-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">FIELD OFFICER ACTION</span>
          <h2>Log an issue</h2>
          <p>Photo is resized before it is saved to this browser.</p>
        </div>
        <Camera size={19} />
      </div>
      <form className="issue-form" onSubmit={submit}>
        <label>
          Asset
          <select
            value={assetId}
            onChange={(event) => {
              const nextId = event.currentTarget.value as AssetId;
              setAssetId(nextId);
              setPartId(getAsset(nextId).parts[0].id);
            }}
          >
            {assetList.map((asset) => (
              <option key={asset.id} value={asset.id}>
                {asset.shortName} ({ASSET_TYPE_LABELS[asset.type]}{asset.isDemoAsset ? ' · DEMO' : ''})
              </option>
            ))}
          </select>
        </label>
        <label>
          Component
          <select value={partId} onChange={(event) => setPartId(event.currentTarget.value)}>
            {selectedAsset.parts.map((part) => <option key={part.id} value={part.id}>{part.name}</option>)}
          </select>
        </label>
        <label>
          Severity
          <select value={severity} onChange={(event) => setSeverity(event.currentTarget.value as WorkSeverity)}>
            {(['Low', 'Moderate', 'High'] as const).map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label className="issue-note-field">
          Field note
          <textarea
            value={note}
            onChange={(event) => setNote(event.currentTarget.value)}
            minLength={3}
            maxLength={500}
            rows={2}
            placeholder="Describe what you observed."
            required
          />
        </label>
        <label className="photo-upload-field">
          <span>Issue photo · JPEG, PNG or WebP up to 10 MB</span>
          <span className="photo-drop">
            <ImagePlus size={17} />
            <span>{processing ? 'Resizing photo…' : photo?.name ?? 'Choose a photo'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => { void choosePhoto(event.currentTarget.files?.[0] ?? null); }}
              required
            />
          </span>
          {photo !== null && <span className="photo-size">Saved image: {(photo.size / 1024).toFixed(0)} KB · resized for browser storage</span>}
        </label>
        <div className="issue-form-footer">
          <span>Demo state stays in localStorage. No backend or account is used.</span>
          <button type="submit" className="button button--primary" disabled={processing || photo === null}>
            Add to board <ArrowRight size={14} />
          </button>
        </div>
        {error && <p className="form-feedback form-feedback--error" role="alert">{error}</p>}
        {success && <p className="form-feedback form-feedback--success" role="status">{success}</p>}
      </form>
    </section>
  );
}

function WorkOrderCard({
  order,
  role,
  onAction,
}: {
  order: FieldWorkOrder;
  role: FieldRole;
  onAction: (workOrderId: string, action: FieldAction) => void;
}) {
  const [assignedTo, setAssignedTo] = useState('Field Officer A');
  const [comment, setComment] = useState('');
  const [afterPhoto, setAfterPhoto] = useState<StoredPhoto | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [processing, setProcessing] = useState(false);
  const overdue = isOverdue(order);
  const asset = getAsset(order.assetId);

  async function chooseAfterPhoto(file: File | null) {
    setPhotoError('');
    setAfterPhoto(null);
    if (file === null) return;
    setProcessing(true);
    try {
      setAfterPhoto(await resizePhoto(file));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'The after photo could not be resized.');
    } finally {
      setProcessing(false);
    }
  }

  const fieldOfficerCanStart = role === 'field_officer'
    && order.status === 'assigned'
    && order.assignedTo === 'Field Officer A';

  return (
    <article className={`work-order-card${order.scenario ? ' work-order-card--scenario' : ''}`}>
      <div className="work-order-top">
        <span className="work-order-id">{order.id}</span>
        {order.scenario && <span className="source-chip source-chip--simulation">SIMULATION</span>}
      </div>
      <h4>{order.summary}</h4>
      <div className="work-order-meta">
        <span>{asset.shortName}</span>
        <span>{ASSET_TYPE_LABELS[asset.type]}{asset.isDemoAsset ? ' · DEMO' : ''}</span>
        <span>{order.partName}</span>
        <span className={`severity-chip severity-chip--${order.severity.toLowerCase()}`}>{order.severity}</span>
      </div>
      <div className="work-order-assignment">
        <UserRound size={13} /> {order.assignedTo ?? 'Awaiting assignment'}
      </div>
      <div className={`work-order-due${overdue ? ' is-overdue' : ''}`}>
        <Clock3 size={13} /> Due {order.dueDate} {overdue && <strong>OVERDUE</strong>}
      </div>
      {order.beforePhoto !== null && (
        <img className="work-order-photo" src={order.beforePhoto.dataUrl} alt={`Issue evidence for ${order.partName}`} />
      )}
      {order.afterPhoto !== null && (
        <a className="photo-proof-link" href={order.afterPhoto.dataUrl} target="_blank" rel="noreferrer">
          <Check size={13} /> After-photo proof saved
        </a>
      )}
      {order.sendBackNote !== null && <p className="sendback-note">Engineer note: {order.sendBackNote}</p>}
      {order.events.length > 0 && (
        <p className="work-order-last-event">{order.events[order.events.length - 1].note}</p>
      )}

      <div className="work-order-actions">
        {role === 'engineer' && order.status === 'reported' && (
          <div className="inline-action">
            <label>
              Assign to
              <select value={assignedTo} onChange={(event) => setAssignedTo(event.currentTarget.value)}>
                <option>Field Officer A</option>
                <option>Field Officer B</option>
              </select>
            </label>
            <button type="button" className="button button--small button--primary" onClick={() => onAction(order.id, { type: 'assign', assignedTo })}>
              Assign
            </button>
          </div>
        )}

        {fieldOfficerCanStart && (
          <button type="button" className="button button--small button--primary" onClick={() => onAction(order.id, { type: 'start' })}>
            Start work <ArrowRight size={12} />
          </button>
        )}

        {role === 'field_officer' && order.status === 'in_progress' && order.assignedTo === 'Field Officer A' && (
          <div className="proof-form">
            <label>
              Work note
              <textarea value={comment} onChange={(event) => setComment(event.currentTarget.value)} rows={2} placeholder="Summarize work completed." />
            </label>
            <label className="proof-file-label">
              <span><ImagePlus size={13} /> {processing ? 'Resizing…' : afterPhoto?.name ?? 'Add after photo'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { void chooseAfterPhoto(event.currentTarget.files?.[0] ?? null); }} />
            </label>
            {photoError && <p className="form-feedback form-feedback--error" role="alert">{photoError}</p>}
            <button
              type="button"
              className="button button--small button--primary"
              disabled={processing || afterPhoto === null || !comment.trim()}
              onClick={() => {
                if (afterPhoto !== null) {
                  onAction(order.id, { type: 'submit-proof', photo: afterPhoto, comment });
                  setComment('');
                  setAfterPhoto(null);
                }
              }}
            >
              Submit proof
            </button>
          </div>
        )}

        {role === 'engineer' && order.status === 'proof_submitted' && (
          <div className="proof-form">
            <label>
              Engineer note
              <textarea value={comment} onChange={(event) => setComment(event.currentTarget.value)} rows={2} placeholder="Add verification or send-back reason." />
            </label>
            <button
              type="button"
              className="button button--small button--primary"
              disabled={!comment.trim()}
              onClick={() => { onAction(order.id, { type: 'verify', comment }); setComment(''); }}
            >
              Verify proof
            </button>
            <button
              type="button"
              className="button button--small button--secondary"
              disabled={!comment.trim()}
              onClick={() => { onAction(order.id, { type: 'send-back', comment }); setComment(''); }}
            >
              <RotateCcw size={12} /> Send back
            </button>
          </div>
        )}

        {role === 'manager' && order.status !== 'closed' && (
          <label className="priority-control">
            Priority
            <select
              value={order.priority}
              onChange={(event) => onAction(order.id, {
                type: 'set-priority',
                priority: event.currentTarget.value as WorkPriority,
              })}
            >
              <option>Routine</option>
              <option>Standard</option>
              <option>Urgent</option>
            </select>
          </label>
        )}

        {role === 'manager' && order.status === 'verified' && (
          <div className="proof-form">
            <label>
              Close-out note
              <textarea value={comment} onChange={(event) => setComment(event.currentTarget.value)} rows={2} placeholder="Record the manager close-out." />
            </label>
            <button type="button" className="button button--small button--primary" disabled={!comment.trim()} onClick={() => {
              onAction(order.id, { type: 'close', comment });
              setComment('');
            }}>
              Close verified work
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function isOverdue(order: FieldWorkOrder): boolean {
  return order.status !== 'closed' && order.dueDate < new Date().toISOString().slice(0, 10);
}
