import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, ClipboardList, ImagePlus, ShieldAlert } from 'lucide-react';
import type { SampleAsset } from '../data/sampleAssets';
import type {
  ImageEvidence,
  WorkOrderAction,
  WorkOrderRecord,
  WorkflowRole,
} from '../domain/workflow';
import { validateImageEvidence } from '../domain/workflow';
import type {
  IssueRecord,
  IssueType,
  RecommendationRecord,
} from '../data/sampleWorkflow';
import { RiskLabel } from './RiskLabel';

const issueTypeLabels: Record<IssueType, string> = {
  pothole: 'Pothole',
  surface_damage: 'Surface damage',
  blocked_drain: 'Blocked drain',
  waterlogging: 'Waterlogging',
  other: 'Other',
};

const statusLabels: Record<WorkOrderRecord['status'], string> = {
  approved: 'Approved',
  assigned: 'Assigned',
  in_progress: 'In progress',
  proof_submitted: 'Proof submitted',
  closed: 'Closed',
};

export interface IssueDraft {
  assetId: string;
  type: IssueType;
  locationNote: string;
  description: string;
  photo: File;
}

interface OperationsProps {
  assets: SampleAsset[];
  issues: IssueRecord[];
  recommendations: RecommendationRecord[];
  workOrders: WorkOrderRecord[];
  role: WorkflowRole;
  actorName: string;
  message: string;
  onReport: (draft: IssueDraft) => void;
  onDecision: (recommendationId: string, decision: 'approve' | 'reject', comment: string) => void;
  onTransition: (workOrderId: string, action: WorkOrderAction) => void;
}

function SampleOnlyNote() {
  return (
    <p className="sample-note">
      Sample workspace only. Changes and selected photos are held in this browser session and are not uploaded or saved.
    </p>
  );
}

function OperationMessage({ children }: { children: string }) {
  return <p className="form-message operation-message" role="alert">{children}</p>;
}

function EvidencePreview({ file, workOrderId }: { file: File; workOrderId: string }) {
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (imageRef.current) imageRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return <img className="proof-preview" ref={imageRef} alt={`After photo proof for ${workOrderId}`} />;
}

export function IssuesPage({
  assets,
  issues,
  recommendations,
  role,
  message,
  onReport,
  onNavigate,
}: Pick<OperationsProps, 'assets' | 'issues' | 'recommendations' | 'role' | 'message'> & {
  onReport: OperationsProps['onReport'];
  onNavigate: () => void;
}) {
  const [assetId, setAssetId] = useState(assets[0]?.id ?? '');
  const [type, setType] = useState<IssueType>('surface_damage');
  const [locationNote, setLocationNote] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setPhoto(selected);
    setError(selected ? validateImageEvidence(selected) ?? '' : '');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    const photoError = validateImageEvidence(photo);
    if (photoError) {
      setError(photoError);
      return;
    }
    if (!locationNote.trim() || !description.trim()) {
      setError('Add a location and issue note before submitting.');
      return;
    }
    if (!photo) return;
    onReport({ assetId, type, locationNote, description, photo });
    setLocationNote('');
    setDescription('');
    setPhoto(null);
    event.currentTarget.reset();
    setAssetId(assets[0]?.id ?? '');
    setType('surface_damage');
    setSuccess('Issue added to the sample workflow. A rule-based recommendation is ready for engineer review.');
  }

  const pendingCount = recommendations.filter((recommendation) => recommendation.status === 'pending').length;

  return (
    <div className="operations-page">
      {message && <OperationMessage>{message}</OperationMessage>}
      <SampleOnlyNote />
      <section className="card operation-card" aria-labelledby="issue-form-heading">
        <div className="panel-heading">
          <div>
            <h2 id="issue-form-heading">Report an issue</h2>
            <p>Add the affected sample asset, location, a note and a photo.</p>
          </div>
          <ShieldAlert size={18} aria-hidden="true" />
        </div>
        <form className="operation-form" onSubmit={submit}>
          <label>
            Asset
            <select value={assetId} onChange={(event) => setAssetId(event.target.value)} required>
              {assets.map((asset) => <option key={asset.id} value={asset.id}>{asset.name} · {asset.type}</option>)}
            </select>
          </label>
          <label>
            Issue type
            <select value={type} onChange={(event) => setType(event.target.value as IssueType)}>
              {Object.entries(issueTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="operation-form-wide">
            Location on or near the asset
            <input
              value={locationNote}
              onChange={(event) => setLocationNote(event.target.value)}
              maxLength={500}
              required
              placeholder="For example, near the north gate"
            />
          </label>
          <label className="operation-form-wide">
            Issue note
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={4000}
              minLength={2}
              required
              rows={3}
              placeholder="Describe what you observed."
            />
          </label>
          <label className="operation-form-wide">
            Photo · JPEG, PNG or WebP, up to 10 MB
            <span className="file-input-wrap">
              <ImagePlus size={16} aria-hidden="true" />
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} required />
            </span>
            {photo && <span className="file-name">{photo.name}</span>}
          </label>
          {error && <OperationMessage>{error}</OperationMessage>}
          {success && <p className="success-message" role="status">{success}</p>}
          <div className="operation-form-actions operation-form-wide">
            <span className="form-hint">Report an issue as any organization role.</span>
            <button type="submit" className="button-primary">Submit issue <ArrowRight size={14} aria-hidden="true" /></button>
          </div>
        </form>
      </section>

      <section className="card operation-card" aria-labelledby="issue-list-heading">
        <div className="panel-heading">
          <div>
            <h2 id="issue-list-heading">Reported issues</h2>
            <p>{issues.length} sample records · {pendingCount} recommendations pending engineer review</p>
          </div>
          {pendingCount > 0 && role === 'engineer' && (
            <button type="button" className="text-link" onClick={onNavigate}>Review recommendations <ArrowRight size={13} aria-hidden="true" /></button>
          )}
        </div>
        {issues.length === 0 ? (
          <div className="empty-panel operation-empty">
            <div><h3>No issues reported yet</h3><p>Use the form above to add the first issue.</p></div>
          </div>
        ) : (
          <div className="issue-list">
            {issues.map((issue) => {
              const asset = assets.find((item) => item.id === issue.assetId);
              return (
                <article className="issue-row" key={issue.id}>
                  <span className="issue-icon"><ShieldAlert size={16} aria-hidden="true" /></span>
                  <div className="issue-main">
                    <div className="issue-title-row">
                      <strong>{issueTypeLabels[issue.type]} · {asset?.name ?? 'Unknown sample asset'}</strong>
                      <span className={`workflow-badge workflow-${issue.status}`}>{issue.status.replaceAll('_', ' ')}</span>
                    </div>
                    <p>{issue.description}</p>
                    <span className="issue-meta">{issue.id} · {issue.locationNote} · {issue.photoName} · Score {issue.riskScore} · {new Date(issue.reportedAt).toLocaleDateString()}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function RecommendationsPage({
  assets,
  issues,
  recommendations,
  role,
  message,
  onDecision,
}: Pick<OperationsProps, 'assets' | 'issues' | 'recommendations' | 'role' | 'message' | 'onDecision'>) {
  const [comments, setComments] = useState<Record<string, string>>({});
  const [error, setError] = useState<{ recommendationId: string; message: string } | null>(null);
  const pending = recommendations.filter((recommendation) => recommendation.status === 'pending');

  function decide(recommendationId: string, decision: 'approve' | 'reject') {
    const comment = comments[recommendationId] ?? '';
    if (!comment.trim()) {
      setError({ recommendationId, message: 'Add a decision comment before approving or rejecting.' });
      return;
    }
    setError(null);
    onDecision(recommendationId, decision, comment);
    setComments((current) => ({ ...current, [recommendationId]: '' }));
  }

  return (
    <div className="operations-page">
      {message && <OperationMessage>{message}</OperationMessage>}
      <SampleOnlyNote />
      <section className="card operation-card" aria-labelledby="recommendations-heading">
        <div className="panel-heading">
          <div>
            <h2 id="recommendations-heading">Rule-based recommendations</h2>
            <p>Template actions are prompts for engineer review, not automated work orders.</p>
          </div>
          <span className="count-chip">{pending.length} pending</span>
        </div>
        {recommendations.length === 0 ? (
          <div className="empty-panel operation-empty">
            <div><h3>No recommendations yet</h3><p>Report an issue to generate a sample recommendation.</p></div>
          </div>
        ) : (
          <div className="recommendation-list">
            {recommendations.map((recommendation) => {
              const issue = issues.find((item) => item.id === recommendation.issueId);
              const asset = assets.find((item) => item.id === recommendation.assetId);
              return (
                <article className="recommendation-card" key={recommendation.id}>
                  <div className="recommendation-header">
                    <div>
                      <span className="eyebrow">{recommendation.id} · {issue?.id ?? 'Sample issue'}</span>
                      <h3>{asset?.name ?? 'Unknown sample asset'}</h3>
                    </div>
                    <div className="recommendation-risk">
                      {asset && <RiskLabel score={asset.score} />}
                      <span className={`workflow-badge workflow-${recommendation.status}`}>{recommendation.status}</span>
                    </div>
                  </div>
                  <div className="recommendation-action">
                    <span className="recommendation-label">Suggested action</span>
                    <p>{recommendation.suggestedAction}</p>
                  </div>
                  <div className="recommendation-reasons">
                    <span className="recommendation-label">Reasons to review</span>
                    <ul>{recommendation.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
                  </div>
                  {recommendation.status !== 'pending' ? (
                    <p className="decision-summary">
                      {recommendation.status === 'approved' ? 'Approved' : 'Rejected'} by {recommendation.decidedBy ?? 'sample engineer'}
                      {recommendation.decisionComment ? ` · ${recommendation.decisionComment}` : ''}
                    </p>
                  ) : role === 'engineer' ? (
                    <div className="decision-controls">
                      <label htmlFor={`decision-${recommendation.id}`}>Engineer decision comment</label>
                      <textarea
                        id={`decision-${recommendation.id}`}
                        value={comments[recommendation.id] ?? ''}
                        onChange={(event) => setComments((current) => ({ ...current, [recommendation.id]: event.target.value }))}
                        rows={2}
                        maxLength={2000}
                        required
                      />
                      <div className="operation-form-actions">
                        <button type="button" className="button-secondary" onClick={() => decide(recommendation.id, 'reject')}>Reject</button>
                        <button type="button" className="button-primary" onClick={() => decide(recommendation.id, 'approve')}>Approve and create work order</button>
                      </div>
                    </div>
                  ) : (
                    <p className="role-hint">An Engineer must approve or reject this recommendation.</p>
                  )}
                  {error?.recommendationId === recommendation.id && (
                    <OperationMessage>{error.message}</OperationMessage>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function WorkOrdersPage({
  assets,
  workOrders,
  role,
  actorName,
  message,
  onTransition,
}: Pick<OperationsProps, 'assets' | 'workOrders' | 'role' | 'actorName' | 'message' | 'onTransition'>) {
  const [assignees, setAssignees] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [photos, setPhotos] = useState<Record<string, File | null>>({});
  const [error, setError] = useState('');

  function transition(workOrderId: string, action: WorkOrderAction) {
    setError('');
    onTransition(workOrderId, action);
  }

  function choosePhoto(workOrderId: string, event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setPhotos((current) => ({ ...current, [workOrderId]: selected }));
    setError(selected ? validateImageEvidence(selected) ?? '' : '');
  }

  function submitProof(workOrder: WorkOrderRecord) {
    const photo = photos[workOrder.id];
    const fileError = validateImageEvidence(photo ?? null);
    if (fileError) {
      setError(fileError);
      return;
    }
    const comment = comments[workOrder.id] ?? '';
    if (!comment.trim()) {
      setError('Add a work note with the after photo.');
      return;
    }
    if (!photo) return;
    const evidence: ImageEvidence = {
      name: photo.name,
      type: photo.type,
      size: photo.size,
      file: photo,
    };
    transition(workOrder.id, { type: 'submit-proof', photo: evidence, comment });
    setPhotos((current) => ({ ...current, [workOrder.id]: null }));
  }

  return (
    <div className="operations-page">
      {message && <OperationMessage>{message}</OperationMessage>}
      <SampleOnlyNote />
      <section className="card operation-card" aria-labelledby="work-orders-heading">
        <div className="panel-heading">
          <div>
            <h2 id="work-orders-heading">Work order pipeline</h2>
            <p>Approved → Assigned → In progress → Proof submitted → Closed</p>
          </div>
          <ClipboardList size={18} aria-hidden="true" />
        </div>
        {workOrders.length === 0 ? (
          <div className="empty-panel operation-empty">
            <div><h3>No work orders yet</h3><p>Approving a recommendation creates the first sample work order.</p></div>
          </div>
        ) : (
          <div className="work-order-list">
            {workOrders.map((workOrder) => {
              const asset = assets.find((item) => item.id === workOrder.assetId);
              return (
                <article className="work-order-card" key={workOrder.id}>
                  <div className="work-order-header">
                    <div>
                      <span className="eyebrow">{workOrder.id} · {workOrder.issueId}</span>
                      <h3>{asset?.name ?? 'Unknown sample asset'}</h3>
                    </div>
                    <span className={`workflow-badge workflow-${workOrder.status}`}>{statusLabels[workOrder.status]}</span>
                  </div>
                  <p className="work-order-description">{workOrder.description}</p>
                  <ol className="work-order-steps" aria-label="Work order progress">
                    {Object.entries(statusLabels).map(([status, label]) => (
                      <li
                        className={workOrder.status === status ? 'step-current' : ''}
                        aria-current={workOrder.status === status ? 'step' : undefined}
                        key={status}
                      >
                        <span>{label}</span>
                      </li>
                    ))}
                  </ol>
                  {workOrder.assignedTo && <p className="work-order-assignee">Assigned to <strong>{workOrder.assignedTo}</strong></p>}
                  {workOrder.afterPhotoName && (
                    <p className="proof-file"><CheckCircle2 size={15} aria-hidden="true" /> After photo selected: <strong>{workOrder.afterPhotoName}</strong></p>
                  )}
                  {workOrder.afterPhoto?.file && (
                    <EvidencePreview file={workOrder.afterPhoto.file} workOrderId={workOrder.id} />
                  )}

                  {workOrder.status === 'approved' && role === 'engineer' && (
                    <div className="work-order-controls">
                      <label htmlFor={`assignee-${workOrder.id}`}>Assign to field staff</label>
                      <div className="inline-controls">
                        <select
                          id={`assignee-${workOrder.id}`}
                          value={assignees[workOrder.id] ?? ''}
                          onChange={(event) => setAssignees((current) => ({ ...current, [workOrder.id]: event.target.value }))}
                        >
                          <option value="">Choose field staff</option>
                          <option value="Sample Field Staff">Sample Field Staff</option>
                        </select>
                        <button
                          type="button"
                          className="button-primary"
                          disabled={!assignees[workOrder.id]}
                          onClick={() => transition(workOrder.id, { type: 'assign', assignedTo: assignees[workOrder.id] ?? '' })}
                        >
                          Assign
                        </button>
                      </div>
                    </div>
                  )}

                  {workOrder.status === 'assigned' && role === 'field_staff' && workOrder.assignedTo === actorName && (
                    <div className="work-order-controls">
                      <button type="button" className="button-primary" onClick={() => transition(workOrder.id, { type: 'start' })}>Start work</button>
                    </div>
                  )}

                  {workOrder.status === 'in_progress' && role === 'field_staff' && workOrder.assignedTo === actorName && (
                    <div className="work-order-controls">
                      <label htmlFor={`proof-${workOrder.id}`}>After photo · JPEG, PNG or WebP, up to 10 MB</label>
                      <span className="file-input-wrap">
                        <ImagePlus size={16} aria-hidden="true" />
                        <input
                          id={`proof-${workOrder.id}`}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) => choosePhoto(workOrder.id, event)}
                        />
                      </span>
                      {photos[workOrder.id] && <span className="file-name">{photos[workOrder.id]?.name}</span>}
                      <label htmlFor={`work-note-${workOrder.id}`}>Work note</label>
                      <textarea
                        id={`work-note-${workOrder.id}`}
                        value={comments[workOrder.id] ?? ''}
                        onChange={(event) => setComments((current) => ({ ...current, [workOrder.id]: event.target.value }))}
                        rows={2}
                        maxLength={2000}
                      />
                      <button type="button" className="button-primary" onClick={() => submitProof(workOrder)}>Submit proof</button>
                    </div>
                  )}

                  {workOrder.status === 'proof_submitted' && role === 'engineer' && (
                    <div className="work-order-controls">
                      <label htmlFor={`verify-${workOrder.id}`}>Verification comment</label>
                      <textarea
                        id={`verify-${workOrder.id}`}
                        value={comments[workOrder.id] ?? ''}
                        onChange={(event) => setComments((current) => ({ ...current, [workOrder.id]: event.target.value }))}
                        rows={2}
                        maxLength={2000}
                      />
                      <button
                        type="button"
                        className="button-primary"
                        onClick={() => transition(workOrder.id, { type: 'verify', comment: comments[workOrder.id] ?? '' })}
                      >
                        Verify and close
                      </button>
                    </div>
                  )}

                  {(workOrder.status === 'approved' && role !== 'engineer')
                    || (workOrder.status === 'proof_submitted' && role !== 'engineer')
                    || (['assigned', 'in_progress'].includes(workOrder.status) && role !== 'field_staff') ? (
                      <p className="role-hint">The next action is available to the assigned role.</p>
                    ) : null}

                  <details className="work-order-history">
                    <summary>Activity history ({workOrder.events.length})</summary>
                    <ul>
                      {workOrder.events.map((event, index) => (
                        <li key={`${workOrder.id}-${index}`}>
                          <strong>{statusLabels[event.status]}</strong>
                          <span>{event.note} · {event.actor} · {new Date(event.createdAt).toLocaleString()}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </article>
              );
            })}
          </div>
        )}
      </section>
      {error && <OperationMessage>{error}</OperationMessage>}
    </div>
  );
}
