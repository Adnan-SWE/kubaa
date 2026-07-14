// src/front/JobCircular.jsx
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { T, GlobalStyles } from '../styles/designTokens';

/* ─── Reusable SVG Icons (matching Projects.jsx style) ──────────────────── */
const IconContext = ({ children }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
    {children}
  </svg>
);

const Icons = {
  briefcase: (
    <IconContext>
      <path d="M20 7H4C2.9 7 2 7.9 2 9V19C2 20.1 2.9 21 4 21H20C21.1 21 22 20.1 22 19V9C22 7.9 21.1 7 20 7Z" stroke="currentColor" strokeWidth="1.6" fill="none"/>
      <path d="M16 21V5C16 3.9 15.1 3 14 3H10C8.9 3 8 3.9 8 5V21" stroke="currentColor" strokeWidth="1.6" fill="none"/>
    </IconContext>
  ),
  graduation: (
    <IconContext>
      <path d="M12 3L2 9L12 15L22 9L12 3Z" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinejoin="round"/>
      <path d="M5 12V17L12 21L19 17V12" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinejoin="round"/>
      <path d="M12 21V15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </IconContext>
  ),
  suitcase: (
    <IconContext>
      <rect x="3" y="7" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" fill="none"/>
      <path d="M8 7V5C8 3.9 8.9 3 10 3H14C15.1 3 16 3.9 16 5V7" stroke="currentColor" strokeWidth="1.6" fill="none"/>
      <path d="M12 12V14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </IconContext>
  ),
  sparkle: (
    <IconContext>
      <path d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinejoin="round"/>
      <path d="M19 5L19.5 7.5L22 8L19.5 8.5L19 11L18.5 8.5L16 8L18.5 7.5L19 5Z" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinejoin="round"/>
    </IconContext>
  ),
  money: (
    <IconContext>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" fill="none"/>
      <path d="M12 6V8M12 16V18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M9 9C9 7.9 9.9 7 11 7H13C14.1 7 15 7.9 15 9C15 10.1 14.1 11 13 11H11C9.9 11 9 11.9 9 13C9 14.1 9.9 15 11 15H13C14.1 15 15 14.1 15 13" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
  building: (
    <IconContext>
      <rect x="4" y="4" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.6" fill="none"/>
      <path d="M8 8H16M8 12H12M8 16H12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
      <rect x="14" y="12" width="2" height="6" fill="currentColor" opacity="0.4"/>
    </IconContext>
  ),
};

function DetailSection({ title, children, icon }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <span style={{ fontSize: 22, display: 'inline-flex', alignItems: 'center', color: T.accentDim }}>
          {icon}
        </span>
        <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 18, color: T.textPrimary, margin: 0 }}>
          {title}
        </h3>
      </div>
      <div style={{ paddingLeft: 32, color: T.textSec, lineHeight: 1.7 }}>{children}</div>
    </div>
  );
}

export default function JobCircular() {
  const { id } = useParams();
  const { data, loading, error } = useFetch(`/public/circulars/${id}`);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', contact: '', file_link: '' });
  const [submitStatus, setSubmitStatus] = useState(null);

  const circular = data;

  useEffect(() => {
    if (circular) {
      document.title = `${circular.position} | Job Circular | GPAD`;
    } else {
      document.title = 'Job Circular | GPAD';
    }
    window.scrollTo(0, 0);
  }, [circular]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    setSubmitStatus('loading');
    try {
      const res = await fetch('/api/public/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          position: circular?.position,
        }),
      });
      if (res.ok) {
        setSubmitStatus('success');
        setFormData({ name: '', email: '', contact: '', file_link: '' });
        setTimeout(() => setShowApplyModal(false), 1500);
      } else {
        setSubmitStatus('error');
      }
    } catch {
      setSubmitStatus('error');
    }
    setTimeout(() => setSubmitStatus(null), 3000);
  };

  if (loading) {
    return (
      <>
        <GlobalStyles />
        <div style={{ background: T.bg, minHeight: '60vh' }}>
          <div className="gw-container" style={{ paddingTop: 100, paddingBottom: 100 }}>
            <div className="gw-skeleton" style={{ width: '60%', height: 40, marginBottom: 24 }} />
            <div className="gw-skeleton" style={{ width: '100%', height: 300, borderRadius: T.radiusLg }} />
          </div>
        </div>
      </>
    );
  }

  if (error || !circular) {
    return (
      <>
        <GlobalStyles />
        <div style={{ background: T.bg, minHeight: '60vh' }}>
          <div className="gw-container" style={{ paddingTop: 100, paddingBottom: 100, textAlign: 'center' }}>
            <div style={{ fontSize: 64, marginBottom: 20 }}>🔍</div>
            <h2 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 28, color: T.textPrimary, marginBottom: 12 }}>
              Circular Not Found
            </h2>
            <p style={{ color: T.textSec, marginBottom: 28 }}>The job circular you're looking for doesn't exist or has been removed.</p>
            <Link to="/careers/vacancy-list" className="gw-btn-primary" style={{ textDecoration: 'none' }}>
              Back to Vacancies
            </Link>
          </div>
        </div>
      </>
    );
  }

  const deadlineFormatted = circular.deadline ? new Date(circular.deadline).toLocaleDateString() : 'Not specified';

  return (
    <>
      <GlobalStyles />
      <div style={{ background: T.bg }}>
        {/* Main Content - No Hero Section */}
        <div className="gw-container" style={{ paddingTop: 'clamp(60px, 5vw, 60px)', paddingBottom: 'clamp(40px, 5vw, 60px)' }}>
          <div style={{ maxWidth: 900, margin: '0 auto' }}>
            {/* Page Title */}
            <div style={{ marginBottom: 32, marginTop: 32, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
              <h1 style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: 'clamp(28px, 4vw, 40px)', color: T.textPrimary, marginBottom: 0 }}>
                {circular.position}
              </h1>
              <Link to="/careers/vacancy-list" style={{ color: T.accentDim, fontSize: 13, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                ← Back to Vacancies
              </Link>
            </div>

            {/* Quick Info Bar */}
            <div style={{
              background: T.surface,
              borderRadius: T.radius,
              padding: '20px 28px',
              marginBottom: 32,
              border: `1px solid ${T.border}`,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
            }}>
              <div>
                <div style={{ fontSize: 12, color: T.textMuted, marginBottom: 4 }}>Vacancy</div>
                <div style={{ fontSize: 20, fontWeight: 700, fontFamily: T.fontDisplay, color: T.accentDim }}>{circular.vacancy || 'Not specified'}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: T.textMuted, marginBottom: 4 }}>Application Deadline</div>
                <div style={{ fontSize: 16, fontWeight: 600, color: '#dc2626' }}>{deadlineFormatted}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: T.textMuted, marginBottom: 4 }}>Employment Status</div>
                <div style={{ fontSize: 15, fontWeight: 500, color: T.textPrimary }}>{circular.employee_status || 'Full-time'}</div>
              </div>
              <Link to="/careers/how-to-apply" className="gw-btn-primary" style={{ padding: '10px 28px' }}>
                Apply Now →
              </Link>
            </div>

            {/* Job Details Grid */}
            <div style={{ background: T.surface, borderRadius: T.radiusLg, border: `1px solid ${T.border}`, padding: 'clamp(24px, 4vw, 40px)' }}>
              <DetailSection title="Job Context" icon={Icons.briefcase}>
                <p>{circular.requirement || 'No specific requirements provided.'}</p>
              </DetailSection>

              <DetailSection title="Educational Requirements" icon={Icons.graduation}>
                <p>{circular.education || 'Graduate in any discipline from a recognized university.'}</p>
              </DetailSection>

              <DetailSection title="Experience Requirements" icon={Icons.suitcase}>
                <p>{circular.experience || 'Freshers are also encouraged to apply.'}</p>
              </DetailSection>

              <DetailSection title="Additional Requirements" icon={Icons.sparkle}>
                <p>{circular.additional_requirement || 'Strong communication skills, team player, and willingness to learn.'}</p>
              </DetailSection>

              <DetailSection title="Salary & Benefits" icon={Icons.money}>
                <p>{circular.salary || 'Negotiable based on experience and qualifications.'}</p>
                <ul style={{ marginTop: 12, paddingLeft: 20 }}>
                  <li>Performance bonus</li>
                  <li>Festival bonuses (2/year)</li>
                  <li>Yearly salary review</li>
                  <li>Professional development opportunities</li>
                </ul>
              </DetailSection>

              <DetailSection title="Workplace" icon={Icons.building}>
                <p>Work at office (Dhaka / Rangpur). Flexible hybrid options available after probation.</p>
              </DetailSection>

              {/* Apply CTA */}
              <div style={{ textAlign: 'center', marginTop: 32, paddingTop: 24, borderTop: `1px solid ${T.border}` }}>
                <Link to="/careers/how-to-apply" className="gw-btn-primary" style={{ fontSize: 16, padding: '14px 36px' }}>
                  Apply for this Position →
                </Link>
                <p style={{ fontSize: 12, color: T.textMuted, marginTop: 16 }}>
                  Last date to apply: {deadlineFormatted}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Application Modal */}
      {showApplyModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: 20,
        }} onClick={() => !submitStatus && setShowApplyModal(false)}>
          <div style={{
            background: T.surface,
            borderRadius: T.radiusLg,
            maxWidth: 500,
            width: '100%',
            padding: '28px 24px',
            position: 'relative',
          }} onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => !submitStatus && setShowApplyModal(false)}
              style={{
                position: 'absolute',
                top: 16,
                right: 20,
                background: 'none',
                border: 'none',
                fontSize: 24,
                cursor: 'pointer',
                color: T.textMuted,
              }}
            >
              ×
            </button>
            <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 22, marginBottom: 8, color: T.textPrimary }}>
              Apply for {circular.position}
            </h3>
            <p style={{ color: T.textMuted, fontSize: 13, marginBottom: 24 }}>Fill out the form below. We'll get back to you soon.</p>

            <form onSubmit={handleSubmitApplication}>
              <input
                type="text"
                name="name"
                placeholder="Full Name *"
                required
                value={formData.name}
                onChange={handleInputChange}
                style={{ width: '100%', padding: 12, marginBottom: 16, border: `1px solid ${T.border}`, borderRadius: 10, fontSize: 14 }}
              />
              <input
                type="email"
                name="email"
                placeholder="Email Address *"
                required
                value={formData.email}
                onChange={handleInputChange}
                style={{ width: '100%', padding: 12, marginBottom: 16, border: `1px solid ${T.border}`, borderRadius: 10, fontSize: 14 }}
              />
              <input
                type="text"
                name="contact"
                placeholder="Phone Number *"
                required
                value={formData.contact}
                onChange={handleInputChange}
                style={{ width: '100%', padding: 12, marginBottom: 16, border: `1px solid ${T.border}`, borderRadius: 10, fontSize: 14 }}
              />
              <input
                type="text"
                name="file_link"
                placeholder="CV Link (Google Drive / Dropbox) *"
                required
                value={formData.file_link}
                onChange={handleInputChange}
                style={{ width: '100%', padding: 12, marginBottom: 20, border: `1px solid ${T.border}`, borderRadius: 10, fontSize: 14 }}
              />
              <button type="submit" className="gw-btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={submitStatus === 'loading'}>
                {submitStatus === 'loading' ? 'Submitting...' : 'Submit Application'}
              </button>
              {submitStatus === 'success' && <p style={{ color: T.accent, marginTop: 12, textAlign: 'center' }}>✓ Application submitted successfully!</p>}
              {submitStatus === 'error' && <p style={{ color: '#dc2626', marginTop: 12, textAlign: 'center' }}>❌ Submission failed. Please try again.</p>}
            </form>
          </div>
        </div>
      )}
    </>
  );
}