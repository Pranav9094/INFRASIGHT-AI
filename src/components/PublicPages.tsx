import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowRight, CheckCircle2, CircleHelp, Route, ShieldCheck } from 'lucide-react';
import { useAuth } from '../auth/auth-context';

type InfoPage = 'privacy' | 'terms' | 'contact';

const organizationTypes = [
  ['campus', 'Campus'],
  ['township', 'Township'],
  ['industrial_estate', 'Industrial estate'],
  ['city_body', 'City body'],
  ['other', 'Other'],
] as const;

function PilotRequestForm() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setSubmitting(true);
    setError('');
    setSuccess('');

    const roadKm = String(formData.get('estimated_road_km') ?? '').trim();
    const payload = {
      contact_name: String(formData.get('contact_name') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      organization_name: String(formData.get('organization_name') ?? '').trim(),
      organization_type: String(formData.get('organization_type') ?? ''),
      estimated_road_km: roadKm ? Number(roadKm) : null,
      message: String(formData.get('message') ?? '').trim(),
      website: String(formData.get('website') ?? ''),
    };

    try {
      const response = await fetch('/api/pilot-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { id?: string; detail?: string | { msg?: string }[] };
      if (!response.ok) {
        const detail = result.detail;
        const errorText = typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((item) => item.msg).filter(Boolean).join(' ')
            : 'The pilot request could not be saved.';
        setError(errorText);
        return;
      }
      if (!result.id) {
        setError('The pilot request service did not confirm that the request was saved.');
        return;
      }
      setSuccess('Your pilot request was saved. The INFRA-SIGHT team can follow up using the contact details provided.');
      form.reset();
    } catch (requestError) {
      if (!(requestError instanceof TypeError) && !(requestError instanceof SyntaxError)) throw requestError;
      setError(requestError instanceof TypeError
        ? 'The pilot request service is unavailable. Please try again later.'
        : 'The pilot request service returned an unreadable response. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="public-contact section-wrap" id="pilot-contact" aria-labelledby="pilot-form-heading">
      <div className="public-contact-copy">
        <span className="public-eyebrow">Book a pilot</span>
        <h2 id="pilot-form-heading">Start with the roads and drains you already manage.</h2>
        <p>Share a few details about your organization. This form only confirms a request after the API reports it was saved.</p>
        <p className="public-form-note">No payment is collected here. Indicative pilot pricing is shown above.</p>
      </div>
      <form className="public-form" onSubmit={(event) => { void submit(event); }}>
        <div className="honeypot-field" aria-hidden="true">
          <label htmlFor="pilot-website">Leave this field empty</label>
          <input id="pilot-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <label>
          Contact name
          <input name="contact_name" autoComplete="name" minLength={2} maxLength={120} required />
        </label>
        <label>
          Work email
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <label>
          Organization
          <input name="organization_name" minLength={2} maxLength={160} required />
        </label>
        <label>
          Organization type
          <select name="organization_type" defaultValue="campus" required>
            {organizationTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>
          Approximate road length (km)
          <input name="estimated_road_km" type="number" min="0" max="100000" step="0.1" />
        </label>
        <label className="public-form-wide">
          What would you like to prioritize?
          <textarea name="message" rows={3} maxLength={2000} />
        </label>
        {error && <p className="public-error" role="alert">{error}</p>}
        {success && <p className="public-success" role="status"><CheckCircle2 size={16} aria-hidden="true" />{success}</p>}
        <div className="public-form-wide public-form-actions">
          <span>Sample preview · Requests are subject to review.</span>
          <button type="submit" className="button-primary" disabled={submitting}>
            {submitting ? 'Sending request…' : 'Request a pilot conversation'}
          </button>
        </div>
      </form>
    </section>
  );
}

export function LandingPage({
  onExplore,
  onSignIn,
  onInfo,
}: {
  onExplore: () => void;
  onSignIn: () => void;
  onInfo: (page: InfoPage) => void;
}) {
  return (
    <div className="public-page">
      <header className="public-header">
        <a className="public-brand" href="#top">
          <span className="brand-mark"><Route size={19} aria-hidden="true" /></span>
          <span><strong>INFRA-SIGHT</strong><small>Know what to repair first.</small></span>
        </a>
        <nav className="public-nav" aria-label="Public navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
          <a href="#pricing">Pricing</a>
          <button type="button" className="button-secondary" onClick={onSignIn}>Sign in</button>
        </nav>
      </header>

      <div className="public-sample-banner">
        <ShieldCheck size={16} aria-hidden="true" />
        <span><strong>Sample preview</strong> · Data and locations are synthetic. Workflow changes are not persisted.</span>
        <button type="button" className="text-link" onClick={onExplore}>Explore workspace <ArrowRight size={13} aria-hidden="true" /></button>
      </div>

      <main id="top">
        <section className="public-hero section-wrap">
          <div className="public-hero-copy">
            <span className="public-eyebrow">Maintenance prioritization for campuses, townships and industrial estates</span>
            <h1>Know what to repair first.</h1>
            <p>Bring road and drainage issues, explainable risk scores and proof-backed work orders into one clear maintenance workflow.</p>
            <div className="public-hero-actions">
              <a className="button-primary" href="#pilot-contact">Book a pilot <ArrowRight size={15} aria-hidden="true" /></a>
              <button type="button" className="button-secondary" onClick={onExplore}>Explore sample workspace</button>
            </div>
            <p className="public-hero-footnote">Rule-based scoring · Human review · Sample data only</p>
          </div>
          <div className="public-preview-card" aria-label="Sample dashboard preview">
            <div className="public-preview-heading">
              <div><span className="public-eyebrow">Workspace overview</span><h2>Maintenance priorities</h2></div>
              <span className="workflow-badge workflow-pending">Sample data</span>
            </div>
            <div className="public-preview-metrics">
              <div><span>High-risk assets</span><strong>2</strong></div>
              <div><span>Open issues</span><strong>5</strong></div>
              <div><span>Work orders</span><strong>5</strong></div>
            </div>
            <div className="public-preview-row"><span><i className="preview-risk-dot preview-high" />North drain · Reach 12</span><strong>83 · High</strong></div>
            <div className="public-preview-row"><span><i className="preview-risk-dot preview-high" />Campus loop · Segment 04</span><strong>74 · High</strong></div>
            <p>Example values only · not connected to a live organization.</p>
          </div>
        </section>

        <section className="public-problem section-wrap" aria-labelledby="problem-heading">
          <div><span className="public-eyebrow">The problem</span><h2 id="problem-heading">Limited maintenance budgets need a clear next step.</h2></div>
          <p>Teams often work across scattered reports and inspections. INFRA-SIGHT is designed to help them compare road and drainage needs, review the reasons behind a score, and track work through verification.</p>
        </section>

        <section className="public-section section-wrap" id="how-it-works" aria-labelledby="how-heading">
          <div className="public-section-heading"><span className="public-eyebrow">How it works</span><h2 id="how-heading">From report to verified work.</h2></div>
          <div className="public-steps">
            {[
              ['01', 'Report an issue', 'Capture the asset, location, a note and a photo.'],
              ['02', 'Review the priority', 'See rule-based risk factors and a suggested action. An Engineer decides what proceeds.'],
              ['03', 'Verify the repair', 'Assign work, submit an after photo and close only after Engineer verification.'],
            ].map(([number, title, copy]) => (
              <article className="public-step-card" key={number}>
                <span>{number}</span><h3>{title}</h3><p>{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="public-section public-features section-wrap" id="features" aria-labelledby="features-heading">
          <div className="public-section-heading"><span className="public-eyebrow">V1 · Roads and drainage</span><h2 id="features-heading">A practical maintenance workflow.</h2></div>
          <div className="public-feature-grid">
            <article><ShieldCheck size={18} aria-hidden="true" /><h3>Explainable risk</h3><p>Review condition, open issues, drainage exposure, traffic importance, asset age and repeat repairs.</p></article>
            <article><Route size={18} aria-hidden="true" /><h3>Asset profiles and map</h3><p>Browse assets, data freshness, history and sample locations on an OpenStreetMap view.</p></article>
            <article><CheckCircle2 size={18} aria-hidden="true" /><h3>Proof-backed work orders</h3><p>Move through assignment, field progress, after-photo proof and Engineer verification.</p></article>
          </div>
          <p className="coming-later-note">Bridges: Coming later.</p>
        </section>

        <section className="public-section public-pricing section-wrap" id="pricing" aria-labelledby="pricing-heading">
          <div className="public-section-heading"><span className="public-eyebrow">Indicative</span><h2 id="pricing-heading">Pricing for a focused pilot.</h2><p>Final scope and pricing depend on the pilot discussion.</p></div>
          <div className="pricing-grid">
            <article className="pricing-card">
              <span className="public-eyebrow">Pilot</span><h3>₹1–2 lakh</h3><p>Up to 25 km · 3 months</p>
              <ul><li>Road and drainage asset review</li><li>Risk prioritization workflow</li><li>Work-order pilot</li></ul>
              <a className="button-secondary" href="#pilot-contact">Discuss a pilot</a>
            </article>
            <article className="pricing-card pricing-featured">
              <span className="public-eyebrow">Standard</span><h3>₹3,000 <small>/ km / year</small></h3><p>For ongoing maintenance planning</p>
              <ul><li>Map and risk scores</li><li>Issues and work orders</li><li>Reports</li></ul>
              <a className="button-secondary" href="#pilot-contact">Discuss Standard</a>
            </article>
            <article className="pricing-card">
              <span className="public-eyebrow">Premium</span><h3>₹5,000 <small>/ km / year</small></h3><p>Standard plus planned capabilities</p>
              <ul><li>All Standard features</li><li>Budget planning · Coming soon</li><li>Contractor performance · Coming soon</li><li>Priority support · Coming soon</li></ul>
              <a className="button-secondary" href="#pilot-contact">Discuss Premium</a>
            </article>
          </div>
        </section>

        <section className="public-section public-faq section-wrap" aria-labelledby="faq-heading">
          <div className="public-section-heading"><span className="public-eyebrow">FAQ</span><h2 id="faq-heading">Before you book.</h2></div>
          <details><summary>Is this a trained AI model? <ArrowDown size={15} aria-hidden="true" /></summary><p>No. V1 scores are rule-based and show their factor breakdown. Missing or stale information lowers confidence; it is not treated as safe.</p></details>
          <details><summary>Which assets are in scope? <ArrowDown size={15} aria-hidden="true" /></summary><p>Roads and drainage are in V1. Bridges are marked Coming later.</p></details>
          <details><summary>Are the dashboard records live? <ArrowDown size={15} aria-hidden="true" /></summary><p>No. This preview uses synthetic sample records and locations. A configured deployment and organization setup are required before using live data.</p></details>
        </section>

        <PilotRequestForm />
      </main>

      <footer className="public-footer">
        <span>INFRA-SIGHT</span>
        <nav aria-label="Footer">
          <button type="button" onClick={() => onInfo('privacy')}>Privacy</button>
          <button type="button" onClick={() => onInfo('terms')}>Terms</button>
          <a href="#pilot-contact">Contact</a>
        </nav>
      </footer>
    </div>
  );
}

export function ForgotPasswordPage({ onBack }: { onBack: () => void }) {
  const { requestPasswordReset, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const result = await requestPasswordReset(email);
      if (result) {
        setError(result);
        return;
      }
      setMessage('If the account exists, password reset instructions will be sent to that email address.');
    } catch (requestError) {
      if (!(requestError instanceof Error)) throw requestError;
      setError(`Password reset could not be requested: ${requestError.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="public-page public-auth-page">
      <a className="public-brand" href="#top" onClick={(event) => { event.preventDefault(); onBack(); }}>
        <span className="brand-mark"><CircleHelp size={18} aria-hidden="true" /></span>
        <span><strong>INFRA-SIGHT</strong><small>Know what to repair first.</small></span>
      </a>
      <section className="card recovery-card" aria-labelledby="recovery-heading">
        <h1 id="recovery-heading">Reset your password</h1>
        <p>Enter your organization account email. If it is registered, reset instructions will be sent.</p>
        {!isConfigured && <p className="public-error" role="status">Password recovery is unavailable until Supabase is configured.</p>}
        <form className="recovery-form" onSubmit={(event) => { void submit(event); }}>
          <label htmlFor="recovery-email">Email</label>
          <input id="recovery-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          {error && <p className="public-error" role="alert">{error}</p>}
          {message && <p className="public-success" role="status">{message}</p>}
          <div className="recovery-actions">
            <button type="button" className="button-secondary" onClick={onBack}>Back to sign in</button>
            <button type="submit" className="button-primary" disabled={submitting || !isConfigured}>{submitting ? 'Sending…' : 'Send reset link'}</button>
          </div>
        </form>
      </section>
      <footer className="public-footer"><span>INFRA-SIGHT</span><span>Privacy · Terms · Contact</span></footer>
    </main>
  );
}
