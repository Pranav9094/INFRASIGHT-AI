import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Droplets,
  FileBarChart2,
  HardHat,
  LayoutDashboard,
  Map,
  Menu,
  Plus,
  Route,
  Search,
  Settings2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from './auth/auth-context';
import { roleLabel } from './auth/supabase';
import { AdminPage } from './components/AdminPage';
import { AssetProfile } from './components/AssetProfile';
import {
  IssuesPage,
  RecommendationsPage,
  WorkOrdersPage,
  type IssueDraft,
} from './components/Operations';
import { ForgotPasswordPage, LandingPage } from './components/PublicPages';
import { RiskLabel } from './components/RiskLabel';
import {
  getRiskBand,
  SAMPLE_ASSETS,
  type SampleAsset,
} from './data/sampleAssets';
import {
  SAMPLE_ISSUES,
  SAMPLE_RECOMMENDATIONS,
  SAMPLE_WORK_ORDERS,
  toWorkflowRole,
  type IssueRecord,
  type RecommendationRecord,
} from './data/sampleWorkflow';
import type { HistoryImportEntry } from './domain/imports';
import {
  decideRecommendation,
  transitionWorkOrder,
  WorkflowError,
  type WorkOrderAction,
  type WorkOrderRecord,
} from './domain/workflow';
import { calculateRiskScore } from './domain/risk';

const MapView = lazy(async () => {
  const module = await import('./components/MapView');
  return { default: module.MapView };
});
const ReportsPage = lazy(async () => {
  const module = await import('./components/ReportsPage');
  return { default: module.ReportsPage };
});

type PageId =
  | 'overview'
  | 'map'
  | 'assets'
  | 'asset-profile'
  | 'issues'
  | 'recommendations'
  | 'work-orders'
  | 'reports'
  | 'admin'
  | 'login'
  | 'landing'
  | 'forgot-password'
  | 'privacy'
  | 'terms'
  | 'contact';

type UserRole = 'Admin' | 'Engineer' | 'Field staff';

function isUserRole(value: string): value is UserRole {
  return value === 'Admin' || value === 'Engineer' || value === 'Field staff';
}

const pageDetails: Record<PageId, { title: string; description: string }> = {
  overview: {
    title: 'Overview',
    description: 'A clear view of what needs attention across your roads and drainage.',
  },
  map: {
    title: 'Map',
    description: 'Explore asset locations and maintenance priorities by zone.',
  },
  assets: {
    title: 'Assets',
    description: 'Browse road and drainage assets with their latest sample risk scores.',
  },
  'asset-profile': {
    title: 'Asset profile',
    description: 'Review risk factors, confidence, freshness and sample history for an asset.',
  },
  issues: {
    title: 'Issues',
    description: 'Review reported road and drainage issues.',
  },
  recommendations: {
    title: 'Recommendations',
    description: 'Review suggested actions and their supporting factors.',
  },
  'work-orders': {
    title: 'Work orders',
    description: 'Track approved work from assignment through proof and verification.',
  },
  reports: {
    title: 'Reports',
    description: 'Summaries and exports for maintenance planning.',
  },
  admin: {
    title: 'Administration',
    description: 'Manage your organization, team access and settings.',
  },
  login: {
    title: 'Sign in',
    description: 'Sign in to your organization account.',
  },
  landing: {
    title: 'Know what to repair first.',
    description: 'Road and drainage maintenance prioritization.',
  },
  'forgot-password': {
    title: 'Reset your password',
    description: 'Request a password reset for your organization account.',
  },
  privacy: {
    title: 'Privacy',
    description: 'Privacy information for the INFRA-SIGHT pilot.',
  },
  terms: {
    title: 'Terms',
    description: 'Terms for the INFRA-SIGHT pilot.',
  },
  contact: {
    title: 'Contact',
    description: 'Get in touch about a pilot.',
  },
};

const workspaceNavigation: {
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
  count?: string;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'map', label: 'Map', icon: Map },
  { id: 'assets', label: 'Assets', icon: Route },
  { id: 'issues', label: 'Issues', icon: ShieldAlert },
  { id: 'recommendations', label: 'Recommendations', icon: Activity },
  { id: 'work-orders', label: 'Work orders', icon: ClipboardList },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
];

const pageCopy: Partial<Record<PageId, string>> = {
  reports: 'Monthly summaries and exports are being added for the pilot workflow.',
  admin: 'Organization and user administration will be available to pilot administrators.',
  privacy: 'Draft — this policy must be reviewed and completed before collecting real organization or user data.',
  terms: 'Draft — these terms must be reviewed and completed before inviting pilot users.',
  contact: 'Pilot enquiry form and contact details will be available with the public pilot page.',
};

function SignInPage({ onCancel, onForgotPassword }: { onCancel: () => void; onForgotPassword: () => void }) {
  const { signIn, state } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (state.status === 'signed_in') onCancel();
  }, [onCancel, state.status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setSubmitting(true);
    const error = await signIn(email, password);
    setSubmitting(false);
    if (error) setMessage(error);
  }

  return (
    <section className="card auth-card" aria-labelledby="sign-in-heading">
      <div>
        <h2 id="sign-in-heading">Sign in to your workspace</h2>
        <p>Use the account provided by your organization administrator.</p>
      </div>
      <form className="auth-form" onSubmit={(event) => { void submit(event); }}>
        <label htmlFor="sign-in-email">Email</label>
        <input
          autoComplete="username"
          id="sign-in-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <label htmlFor="sign-in-password">Password</label>
        <input
          autoComplete="current-password"
          id="sign-in-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {(message || state.status === 'error') && (
          <p className="form-message" role="alert">
            {message || (state.status === 'error' ? state.message : '')}
          </p>
        )}
        {state.status === 'loading' && <p className="form-hint" role="status">Checking your organization access…</p>}
        <div className="auth-actions">
          <button type="button" className="button-secondary" onClick={onCancel}>Back to sample workspace</button>
          <button type="button" className="text-link" onClick={onForgotPassword}>Forgot password?</button>
          <button type="submit" className="button-primary" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </div>
      </form>
    </section>
  );
}

function AssetRows({
  assets,
  onSelect,
}: {
  assets: SampleAsset[];
  onSelect?: (asset: SampleAsset) => void;
}) {
  if (assets.length === 0) {
    return (
      <div className="empty-panel">
        <div>
          <Search size={22} aria-hidden="true" />
          <h2>No sample assets match</h2>
          <p>Try a different search term or clear the search field.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="asset-table">
        <thead>
          <tr>
            <th scope="col">Asset</th>
            <th scope="col">Type</th>
            <th scope="col">Risk score</th>
            <th scope="col">Confidence</th>
            <th scope="col">Zone</th>
            {onSelect && <th scope="col"><span className="sr-only">Open</span></th>}
          </tr>
        </thead>
        <tbody>
          {assets.map((asset) => {
            const AssetIcon = asset.type === 'Road' ? Route : Droplets;
            return (
              <tr key={asset.id}>
                <td>
                  <div className="asset-name">
                    <span className="asset-type-icon">
                      <AssetIcon size={15} aria-hidden="true" />
                    </span>
                    <div>
                      <strong>{asset.name}</strong>
                      <span>{asset.id}</span>
                    </div>
                  </div>
                </td>
                <td>{asset.type}</td>
                <td>
                  <RiskLabel score={asset.score} />
                  <span className="score-value"> · {asset.score}</span>
                </td>
                <td className="confidence-cell">{asset.confidence}%</td>
                <td>{asset.zone}</td>
                {onSelect && (
                  <td>
                    <button
                      type="button"
                      className="icon-action"
                      aria-label={`Open ${asset.name} profile`}
                      onClick={() => onSelect(asset)}
                    >
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Overview({
  assets,
  issues,
  workOrders,
  onNavigate,
  onOpenAsset,
}: {
  assets: SampleAsset[];
  issues: IssueRecord[];
  workOrders: WorkOrderRecord[];
  onNavigate: (page: PageId) => void;
  onOpenAsset: (asset: SampleAsset) => void;
}) {
  const highRiskCount = assets.filter((asset) => getRiskBand(asset.score) === 'High').length;
  const highestRiskScore = Math.max(...assets.map((asset) => asset.score));
  const openIssueCount = issues.filter((issue) => issue.status !== 'closed').length;
  const inProgressCount = workOrders.filter((workOrder) => workOrder.status === 'in_progress').length;
  const cards = [
    { label: 'High-risk assets', value: String(highRiskCount), detail: 'Across roads and drainage', icon: ShieldAlert },
    { label: 'Open issues', value: String(openIssueCount), detail: 'Awaiting review or action', icon: Activity },
    { label: 'Work orders in progress', value: String(inProgressCount), detail: 'Sample workflow status', icon: HardHat },
    { label: 'Average closure time', value: '4.8 days', detail: 'Sample data · last 30 days', icon: CalendarDays },
  ];

  return (
    <>
      <div className="metric-grid">
        {cards.map(({ label, value, detail, icon: Icon }) => (
          <article className="card metric-card" key={label}>
            <div className="metric-topline">
              <span>{label}</span>
              <span className="metric-icon"><Icon size={16} aria-hidden="true" /></span>
            </div>
            <div className="metric-value"><strong>{value}</strong></div>
            <div className="metric-detail">{detail}</div>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="card" aria-labelledby="priority-heading">
          <div className="panel-heading">
            <div>
              <h2 id="priority-heading">Assets to review</h2>
              <p>Prioritized by sample rule-based risk score</p>
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate('assets')}>
              View assets <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>
          <AssetRows assets={assets.slice(0, 4)} onSelect={onOpenAsset} />
        </section>

        <section className="card" aria-labelledby="work-status-heading">
          <div className="panel-heading">
            <div>
              <h2 id="work-status-heading">Work order status</h2>
              <p>Sample data · {workOrders.length} total work orders</p>
            </div>
            <button type="button" className="icon-action" aria-label="View all work orders" onClick={() => onNavigate('work-orders')}>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="side-panel-content">
            {([
              ['Approved', 'approved', 'status-approved'],
              ['Assigned', 'assigned', 'status-progress'],
              ['In progress', 'in_progress', 'status-progress'],
              ['Proof submitted', 'proof_submitted', 'status-proof'],
              ['Closed', 'closed', ''],
            ] as const).map(([label, statusValue, statusClass]) => (
              <div className="status-row" key={label}>
                <span className="status-count"><i className={statusClass} aria-hidden="true" />{label}</span>
                <strong>{workOrders.filter((workOrder) => workOrder.status === statusValue).length}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="card history-card" aria-labelledby="activity-heading">
          <div className="panel-heading">
            <div>
              <h2 id="activity-heading">Recent activity</h2>
              <p>Sample data · example activity log</p>
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate('issues')}>View issues <ArrowRight size={13} aria-hidden="true" /></button>
          </div>
          <div className="history-list">
            <div className="history-item">
              <span className="history-marker"><ShieldAlert size={14} aria-hidden="true" /></span>
              <div><strong>Surface damage reported</strong><span>Campus loop · Segment 04 · 22 minutes ago</span></div>
            </div>
            <div className="history-item">
              <span className="history-marker"><CheckCircle2 size={14} aria-hidden="true" /></span>
              <div><strong>Recommendation approved</strong><span>North drain · Zone B · 1 hour ago</span></div>
            </div>
            <div className="history-item">
              <span className="history-marker"><ClipboardList size={14} aria-hidden="true" /></span>
              <div><strong>Work order assigned</strong><span>East access road · Crew 02 · 3 hours ago</span></div>
            </div>
          </div>
        </section>

        <section className="card attention-card" aria-labelledby="attention-heading">
          <div className="panel-heading">
            <div>
              <h2 id="attention-heading">Priority snapshot</h2>
              <p>Sample data · not a live feed</p>
            </div>
            <ArrowDownRight size={17} aria-hidden="true" />
          </div>
          <div className="priority-summary">
            <div><span className="priority-number">{highRiskCount}</span><RiskLabel score={highestRiskScore} /></div>
            <p>Sample assets currently fall in the high-risk band. Review each factor breakdown before deciding what to repair.</p>
            <button type="button" className="button-primary" onClick={() => onNavigate('recommendations')}>Review recommendations <ArrowRight size={14} aria-hidden="true" /></button>
          </div>
        </section>
      </div>
    </>
  );
}

export default function LegacyApp() {
  const [page, setPage] = useState<PageId>('landing');
  const [selectedAsset, setSelectedAsset] = useState<SampleAsset | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole>('Engineer');
  const [assets, setAssets] = useState<SampleAsset[]>(SAMPLE_ASSETS);
  const [issues, setIssues] = useState<IssueRecord[]>(SAMPLE_ISSUES);
  const [recommendations, setRecommendations] = useState<RecommendationRecord[]>(SAMPLE_RECOMMENDATIONS);
  const [workOrders, setWorkOrders] = useState<WorkOrderRecord[]>(SAMPLE_WORK_ORDERS);
  const [sampleOrganizationName, setSampleOrganizationName] = useState('Sample organization');
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const { state: authState, isConfigured, signOut } = useAuth();
  const [authMessage, setAuthMessage] = useState('');
  const [workflowMessage, setWorkflowMessage] = useState('');

  const visibleAssets = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...assets]
      .filter((asset) => !query || `${asset.name} ${asset.id} ${asset.zone} ${asset.type}`.toLowerCase().includes(query))
      .sort((left, right) => right.score - left.score);
  }, [assets, search]);

  const details = pageDetails[page];
  const roleCandidate = authState.status === 'signed_in'
    ? roleLabel(authState.profile.role)
    : previewRole;
  const role = isUserRole(roleCandidate) ? roleCandidate : previewRole;
  const workflowRole = toWorkflowRole(role);
  const actorName = authState.status === 'signed_in'
    ? authState.profile.displayName
    : role === 'Field staff'
      ? 'Sample Field Staff'
      : role === 'Engineer'
        ? 'Sample Engineer'
        : 'Sample Admin';

  const navigate = useCallback((nextPage: PageId) => {
    setPage(nextPage);
    setMenuOpen(false);
    setWorkflowMessage('');
  }, []);
  const returnToOverview = useCallback(() => navigate('overview'), [navigate]);
  const openAsset = useCallback((asset: SampleAsset) => {
    setSelectedAsset(asset);
    navigate('asset-profile');
  }, [navigate]);
  const reportIssue = useCallback((draft: IssueDraft) => {
    const asset = assets.find((item) => item.id === draft.assetId);
    if (!asset) {
      setWorkflowMessage('The selected sample asset could not be found. Choose an asset and try again.');
      return;
    }

    const riskInputs = {
      ...asset.riskInputs,
      openIssueCount: (asset.riskInputs.openIssueCount ?? 0) + 1,
      observedAt: new Date().toISOString(),
    };
    const risk = calculateRiskScore(riskInputs);
    const issueId = `ISS-${crypto.randomUUID()}`;
    const recommendationId = `REC-${crypto.randomUUID()}`;
    const issue: IssueRecord = {
      id: issueId,
      assetId: asset.id,
      type: draft.type,
      locationNote: draft.locationNote.trim(),
      description: draft.description.trim(),
      photoName: draft.photo.name,
      status: 'under_review',
      riskScore: risk.score,
      reportedBy: actorName,
      reportedAt: new Date().toISOString(),
    };
    const strongestFactors = [...risk.factors]
      .filter((factor) => factor.available)
      .sort((left, right) => right.contribution - left.contribution)
      .slice(0, 3)
      .map((factor) => `${factor.label}: ${Math.round(factor.value)}/100 (${factor.weight}% weight)`);
    const recommendation: RecommendationRecord = {
      id: recommendationId,
      issueId,
      assetId: asset.id,
      status: 'pending',
      suggestedAction: asset.type === 'Road'
        ? 'Inspect the reported road section and confirm repair limits before patching the affected surface.'
        : 'Inspect the reported drain reach, remove any obstruction and record a follow-up flow check.',
      reasons: [
        `Rule-based score recalculated to ${risk.score}/100 (${risk.band} risk); confidence ${risk.confidence}%.`,
        ...strongestFactors,
        'Confirm current site conditions before authorizing work.',
      ],
      decisionComment: null,
      decidedBy: null,
      createdAt: new Date().toISOString(),
    };

    setAssets((current) => current.map((item) => item.id === asset.id
      ? { ...item, riskInputs, risk, score: risk.score, confidence: risk.confidence }
      : item));
    setIssues((current) => [issue, ...current]);
    setRecommendations((current) => [recommendation, ...current]);
    setWorkflowMessage(`Issue ${issueId} recorded in the sample session; recommendation ${recommendationId} is ready for engineer review.`);
  }, [actorName, assets]);

  const decideRecommendationForRecord = useCallback((
    recommendationId: string,
    decision: 'approve' | 'reject',
    comment: string,
  ) => {
    const recommendation = recommendations.find((item) => item.id === recommendationId);
    if (!recommendation) {
      setWorkflowMessage('The recommendation could not be found. Refresh the sample workspace and try again.');
      return;
    }
    try {
      const status = decideRecommendation(recommendation.status, decision, workflowRole, comment);
      setRecommendations((current) => current.map((item) => item.id === recommendationId
        ? { ...item, status, decisionComment: comment.trim(), decidedBy: actorName }
        : item));
      setIssues((current) => current.map((issue) => issue.id === recommendation.issueId
        ? { ...issue, status: decision === 'approve' ? 'linked' : 'under_review' }
        : issue));
      if (decision === 'approve') {
        const workOrderId = `WO-${crypto.randomUUID()}`;
        const workOrder: WorkOrderRecord = {
          id: workOrderId,
          issueId: recommendation.issueId,
          recommendationId,
          assetId: recommendation.assetId,
          status: 'approved',
          assignedTo: null,
          description: recommendation.suggestedAction,
          afterPhotoName: null,
          afterPhoto: null,
          events: [{
            status: 'approved',
            note: `Recommendation approved: ${comment.trim()}`,
            actor: actorName,
            createdAt: new Date().toISOString(),
          }],
        };
        setWorkOrders((current) => [workOrder, ...current]);
        setWorkflowMessage(`Recommendation approved. Work order ${workOrderId} is ready for assignment.`);
      } else {
        setWorkflowMessage('Recommendation rejected with the engineer comment recorded in this sample session.');
      }
    } catch (error) {
      if (!(error instanceof WorkflowError)) throw error;
      setWorkflowMessage(error.message);
    }
  }, [actorName, recommendations, workflowRole]);

  const transitionWorkOrderForRecord = useCallback((workOrderId: string, action: WorkOrderAction) => {
    const workOrder = workOrders.find((item) => item.id === workOrderId);
    if (!workOrder) {
      setWorkflowMessage('The work order could not be found. Refresh the sample workspace and try again.');
      return;
    }
    try {
      const updated = transitionWorkOrder(workOrder, action, workflowRole, actorName);
      setWorkOrders((current) => current.map((item) => item.id === workOrderId ? updated : item));
      if (updated.status === 'closed') {
        setIssues((current) => current.map((issue) => issue.id === updated.issueId
          ? { ...issue, status: 'closed' }
          : issue));
      }
      setWorkflowMessage(`${workOrderId} moved to ${updated.status.replaceAll('_', ' ')} in the sample session.`);
    } catch (error) {
      if (!(error instanceof WorkflowError)) throw error;
      setWorkflowMessage(error.message);
    }
  }, [actorName, workOrders, workflowRole]);
  const importSampleAssets = useCallback((importedAssets: SampleAsset[]) => {
    setAssets((current) => [...current, ...importedAssets]);
  }, []);
  const importSampleHistory = useCallback((entries: HistoryImportEntry[]) => {
    setAssets((current) => current.map((asset) => {
      const importedHistory = entries
        .filter((entry) => entry.assetId === asset.id)
        .map(({ date, event, detail }) => ({ date, event, detail }));
      return importedHistory.length
        ? { ...asset, sampleHistory: [...importedHistory, ...asset.sampleHistory] }
        : asset;
    }));
  }, []);
  const openContact = useCallback(() => {
    setPage('landing');
    window.setTimeout(() => {
      document.getElementById('pilot-contact')?.scrollIntoView({ behavior: 'smooth' });
    }, 0);
  }, []);

  if (page === 'landing') {
    return (
      <LandingPage
        onExplore={() => navigate('overview')}
        onSignIn={() => navigate('login')}
        onInfo={(infoPage) => infoPage === 'contact' ? openContact() : navigate(infoPage)}
      />
    );
  }
  if (page === 'forgot-password') {
    return <ForgotPasswordPage onBack={() => navigate('login')} />;
  }

  return (
    <div className="app-shell">
      <button
        type="button"
        className={`mobile-scrim ${menuOpen ? 'is-visible' : ''}`}
        aria-label="Close navigation"
        onClick={() => setMenuOpen(false)}
      />
      <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
        <button type="button" className="sidebar-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
          <X size={18} aria-hidden="true" />
        </button>
        <a className="brand-lockup" href="#overview" onClick={(event) => { event.preventDefault(); navigate('overview'); }}>
          <span className="brand-mark"><Building2 size={20} aria-hidden="true" /></span>
          <span>
            <span className="brand-name">INFRA-SIGHT</span>
            <span className="brand-tagline">Know what to repair first.</span>
          </span>
        </a>

        <nav aria-label="Workspace">
          <div className="nav-section-label">Workspace</div>
          <ul className="nav-list">
            {workspaceNavigation.map(({ id, label, icon: Icon, count }) => {
              const dynamicCount = id === 'issues'
                ? String(issues.filter((issue) => issue.status !== 'closed').length).padStart(2, '0')
                : id === 'work-orders'
                  ? String(workOrders.filter((workOrder) => workOrder.status !== 'closed').length).padStart(2, '0')
                  : count;
              return (
                <li key={id}>
                  <button
                    type="button"
                    className="nav-link"
                    aria-current={page === id ? 'page' : undefined}
                    onClick={() => navigate(id)}
                  >
                    <Icon className="nav-link-icon" size={17} aria-hidden="true" />
                    <span>{label}</span>
                    {dynamicCount && <span className="nav-count">{dynamicCount}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="nav-section-label nav-section-spaced">Organization</div>
          <ul className="nav-list">
            <li>
              <button type="button" className="nav-link" aria-current={page === 'admin' ? 'page' : undefined} onClick={() => navigate('admin')}>
                <Settings2 className="nav-link-icon" size={17} aria-hidden="true" />
                <span>Settings</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="sidebar-bottom">
          <div className="workspace-card">
            <span className="workspace-avatar"><Building2 size={15} aria-hidden="true" /></span>
            <span className="workspace-meta"><strong>{sampleOrganizationName}</strong><span>Sample workspace</span></span>
            <ChevronDown size={14} aria-hidden="true" />
          </div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-start">
            <button className="mobile-menu-button" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
            <div className="breadcrumb"><span>Workspace</span><span aria-hidden="true"> / </span><strong>{details.title}</strong></div>
          </div>
          <div className="topbar-actions">
            {(page === 'overview' || page === 'assets' || page === 'map') && (
              <label className="search-wrap">
                <Search size={15} aria-hidden="true" />
                <input className="search-input" type="search" placeholder="Search sample assets" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
            )}
            {authState.status === 'signed_in' ? (
              <>
                <span
                  className="role-badge"
                  title={`${authState.profile.displayName} · ${authState.profile.email}`}
                >
                  {role}
                </span>
                <button
                  type="button"
                  className="account-button"
                  onClick={() => {
                    void signOut().then((error) => setAuthMessage(error ?? ''));
                  }}
                >
                  Sign out
                </button>
              </>
            ) : isConfigured && page !== 'login' ? (
              <button type="button" className="account-button" onClick={() => navigate('login')}>Sign in</button>
            ) : page === 'login' ? (
              <span className="account-status">Organization access</span>
            ) : (
              <>
                <label className="sr-only" htmlFor="role-select">Sample role preview</label>
                <select
                  id="role-select"
                  className="role-select"
                  value={previewRole}
                  onChange={(event) => {
                    if (isUserRole(event.target.value)) setPreviewRole(event.target.value);
                  }}
                >
                  <option>Admin</option>
                  <option>Engineer</option>
                  <option>Field staff</option>
                </select>
                <span className="user-avatar" aria-label={`${role} sample user`}>{role === 'Field staff' ? 'FS' : role === 'Admin' ? 'AD' : 'EN'}</span>
              </>
            )}
          </div>
        </header>

        <main className="content-wrap">
          <div className="sample-banner" role="note">
            <Activity size={15} aria-hidden="true" />
            <span>
              <strong>Sample data</strong> — example records only.
              {authState.status === 'signed_in'
                ? ' Your signed-in account does not load live organization records.'
                : ' No live organization data is connected.'}
            </span>
          </div>

          <div className="page-heading">
            <div>
              <div className="eyebrow">Maintenance workspace</div>
              <h1>{details.title}</h1>
              <p>{details.description}</p>
            </div>
            {page === 'overview' && (
              <button type="button" className="button-primary" onClick={() => navigate('issues')}>
                <Plus size={15} aria-hidden="true" /> Report an issue
              </button>
            )}
          </div>

          {authMessage && <p className="form-message" role="alert">{authMessage}</p>}

          {page === 'login' ? (
            <SignInPage onCancel={returnToOverview} onForgotPassword={() => navigate('forgot-password')} />
          ) : page === 'overview' ? (
            <Overview assets={visibleAssets} issues={issues} workOrders={workOrders} onNavigate={navigate} onOpenAsset={openAsset} />
          ) : page === 'assets' ? (
            <section className="card" aria-label="Sample assets">
              <div className="panel-heading">
                <div><h2>Road and drainage assets</h2><p>{visibleAssets.length} sample assets · sorted by risk score</p></div>
              </div>
              <AssetRows assets={visibleAssets} onSelect={openAsset} />
            </section>
          ) : page === 'map' ? (
            <Suspense fallback={<p className="form-hint" role="status">Loading map…</p>}>
              <MapView assets={visibleAssets} searchQuery={search} onOpenAsset={openAsset} />
            </Suspense>
          ) : page === 'asset-profile' && selectedAsset ? (
            <AssetProfile asset={selectedAsset} onBack={() => navigate('assets')} />
          ) : page === 'asset-profile' ? (
            <section className="card empty-panel">
              <div>
                <h2>Select an asset to view its profile</h2>
                <button type="button" className="button-primary" onClick={() => navigate('assets')}>Browse assets</button>
              </div>
            </section>
          ) : page === 'issues' ? (
            <IssuesPage
              assets={assets}
              issues={issues}
              recommendations={recommendations}
              role={workflowRole}
              message={workflowMessage}
              onReport={reportIssue}
              onNavigate={() => navigate('recommendations')}
            />
          ) : page === 'recommendations' ? (
            <RecommendationsPage
              assets={assets}
              issues={issues}
              recommendations={recommendations}
              role={workflowRole}
              message={workflowMessage}
              onDecision={decideRecommendationForRecord}
            />
          ) : page === 'work-orders' ? (
            <WorkOrdersPage
              assets={assets}
              workOrders={workOrders}
              role={workflowRole}
              actorName={actorName}
              message={workflowMessage}
              onTransition={transitionWorkOrderForRecord}
            />
          ) : page === 'reports' ? (
            <Suspense fallback={<p className="form-hint" role="status">Loading reports…</p>}>
              <ReportsPage assets={assets} issues={issues} recommendations={recommendations} workOrders={workOrders} />
            </Suspense>
          ) : page === 'admin' ? (
            <AdminPage
              role={workflowRole}
              assets={assets}
              organizationName={sampleOrganizationName}
              onSaveOrganizationName={setSampleOrganizationName}
              onImportAssets={importSampleAssets}
              onImportHistory={importSampleHistory}
            />
          ) : (
            <section className="card empty-panel">
              <div>
                <div className="empty-icon"><Map size={21} aria-hidden="true" /></div>
                <h2>{details.title}</h2>
                <p>{pageCopy[page]}</p>
              </div>
            </section>
          )}

          <footer className="content-footer">
            <span>INFRA-SIGHT</span>
            <nav className="footer-links" aria-label="Footer">
              <a href="#privacy" onClick={(event) => { event.preventDefault(); navigate('privacy'); }}>Privacy</a>
              <a href="#terms" onClick={(event) => { event.preventDefault(); navigate('terms'); }}>Terms</a>
              <a href="#pilot-contact" onClick={(event) => { event.preventDefault(); openContact(); }}>Contact</a>
            </nav>
          </footer>
        </main>
      </div>
    </div>
  );
}