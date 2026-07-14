// src/front/HowToApply.jsx
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { T, GlobalStyles } from '../styles/designTokens';

/* ─── Reusable SVG Icon Components (matching Projects page style) ──────────── */
const IconContext = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
    {children}
  </svg>
);

const Icons = {
  email: (
    <IconContext>
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  building: (
    <IconContext>
      <rect x="4" y="4" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M8 8H16M8 12H12M8 16H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <rect x="14" y="12" width="2" height="6" fill="currentColor" opacity="0.4"/>
    </IconContext>
  ),
  globe: (
    <IconContext>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  document: (
    <IconContext size={24}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.5" fill="none"/>
      <path d="M16 13H8M16 17H8M10 9H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </IconContext>
  ),
  alertTriangle: (
    <IconContext>
      <path d="M12 2L2 20h20L12 2z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
      <line x1="12" y1="9" x2="12" y2="13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="12" cy="17" r="1.5" fill="currentColor"/>
    </IconContext>
  ),
  phone: (
    <IconContext>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    </IconContext>
  ),
  check: (
    <IconContext>
      <polyline points="20 6 9 17 4 12" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
  bullet: (
    <svg width="6" height="6" viewBox="0 0 6 6" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="3" cy="3" r="2" fill="currentColor"/>
    </svg>
  ),
};

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) el.classList.add('visible');
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

function TimelineStep({ number, title, children, icon }) {
  return (
    <div style={{ display: 'flex', gap: 20, marginBottom: 32 }}>
      <div style={{ flexShrink: 0 }}>
        <div style={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          background: T.accentSubtle,
          border: `2px solid ${T.accent}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 22,
          fontWeight: 700,
          color: T.accentDim,
        }}>
          {icon || number}
        </div>
      </div>
      <div>
        <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 20, color: T.textPrimary, marginBottom: 8 }}>{title}</h3>
        <div style={{ color: T.textSec, lineHeight: 1.7 }}>{children}</div>
      </div>
    </div>
  );
}

function FAQItem({ question, answer }) {
  return (
    <div style={{ marginBottom: 20, borderBottom: `1px solid ${T.border}`, paddingBottom: 16 }}>
      <h4 style={{ fontFamily: T.fontDisplay, fontWeight: 600, fontSize: 16, color: T.textPrimary, marginBottom: 8 }}>{question}</h4>
      <p style={{ fontSize: 14, color: T.textSec, lineHeight: 1.6 }}>{answer}</p>
    </div>
  );
}

export default function HowToApply() {
  const ref = useReveal();

  useEffect(() => {
    document.title = 'How to Apply | GPAD Careers';
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <GlobalStyles />
      <div style={{ background: T.bg }}>
        {/* Main Content - No Hero Section */}
        <div className="gw-container" style={{ paddingTop: 'clamp(48px, 6vw, 80px)', paddingBottom: 'clamp(48px, 6vw, 80px)' }}>
          <div className="gw-reveal" ref={ref}>
            {/* Introduction */}
            <div style={{ maxWidth: 800, margin: '0 auto', textAlign: 'center', marginBottom: 48, marginTop: 36 }}>
              <div className="gw-chip" style={{ display: 'inline-flex', marginBottom: 16 }}>Application Process</div>
              <h1 style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', color: T.textPrimary, marginBottom: 16 }}>
                How to <span style={{ color: T.accentDim }}>Apply</span>
              </h1>
              <p style={{ fontSize: 'clamp(14px, 1.3vw, 16px)', color: T.textSec }}>
                We're looking for passionate professionals to help drive Bangladesh's development. Follow the steps below to submit your application.
              </p>
            </div>

            {/* Timeline Steps */}
            <div style={{ maxWidth: 800, margin: '0 auto', marginBottom: 64 }}>
              <TimelineStep number={1} title="Through Our Official Email" icon={Icons.email}>
                <p>Send your updated CV along with a cover letter to <strong style={{ color: T.accentDim }}>info@gpad.com.bd</strong>. Mention the position you're applying for in the subject line.</p>
                <p style={{ marginTop: 8 }}>Attach your CV (PDF/DOCX) and any relevant portfolio/certificates. Maximum file size: 5MB.</p>
              </TimelineStep>

              <TimelineStep number={2} title="Through Our Corporate Office" icon={Icons.building}>
                <p>Submit a hard copy of your application to our head office:</p>
                <p style={{ background: T.surfaceHigh, padding: 12, borderRadius: 10, marginTop: 8 }}>
                  <strong>GPAD Head Office</strong><br />
                  House 10 (2nd Floor), Road 16/A, Gulshan 1, Dhaka 1212<br />
                  Phone: +88 01717087089
                </p>
                <p>Office hours: Sunday-Thursday, 9:00 AM - 5:30 PM.</p>
              </TimelineStep>

              <TimelineStep number={3} title="Through Our Website" icon={Icons.globe}>
                <p>Visit our <Link to="/careers/vacancy-list" style={{ color: T.accentDim }}>Vacancy List</Link> page, browse open positions, and click "Apply Now" on any job circular. Fill out the online application form and upload your CV.</p>
                <p style={{ marginTop: 8 }}>You'll receive a confirmation email within 24 hours after successful submission.</p>
              </TimelineStep>
            </div>

            {/* Required Documents */}
            <div style={{ maxWidth: 800, margin: '0 auto', marginBottom: 64, background: T.surface, borderRadius: T.radiusLg, border: `1px solid ${T.border}`, padding: 'clamp(24px, 4vw, 36px)' }}>
              <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 22, color: T.textPrimary, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'inline-flex', color: T.accentDim }}>{Icons.document}</span>
                Required Documents
              </h3>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {[
                  'Updated CV / Resume (max 3 pages)',
                  'Cover letter specifying the position',
                  'Recent passport-sized photograph',
                  'Copies of academic certificates',
                  'NID copy (for Bangladeshi nationals)',
                  'Experience certificates (if applicable)',
                ].map((item, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, fontSize: 14, color: T.textSec }}>
                    <span style={{ color: T.accent, display: 'inline-flex' }}>{Icons.check}</span> {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Important Instructions */}
            <div style={{ maxWidth: 800, margin: '0 auto', marginBottom: 64, background: T.accentSubtle, borderRadius: T.radiusLg, padding: 'clamp(24px, 4vw, 36px)', borderLeft: `4px solid ${T.accent}` }}>
              <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 20, color: T.textPrimary, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'inline-flex', color: '#dc2626' }}>{Icons.alertTriangle}</span>
                Important Instructions
              </h3>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {[
                  'Only shortlisted candidates will be contacted for interviews.',
                  'Incomplete applications will not be considered.',
                  'GPAD is an equal opportunity employer. Women and persons with disabilities are encouraged to apply.',
                  'No TA/DA will be provided for interviews.',
                  'Canvassing in any form will lead to disqualification.',
                ].map((item, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 12, fontSize: 14, color: T.textSec }}>
                    <span style={{ color: '#dc2626', display: 'inline-flex', marginTop: 2 }}>{Icons.bullet}</span> {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* FAQ Section */}
            <div style={{ maxWidth: 800, margin: '0 auto', marginBottom: 48 }}>
              <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 24, color: T.textPrimary, marginBottom: 28, textAlign: 'center' }}>
                Frequently Asked Questions
              </h3>
              <FAQItem
                question="Can I apply for multiple positions?"
                answer="Yes, you may apply for up to three positions. Please submit separate applications for each position mentioning the role in the subject line."
              />
              <FAQItem
                question="What is the typical response time?"
                answer="We usually respond within 2–3 weeks after the application deadline. If you don't hear back within 4 weeks, please consider your application unsuccessful for that particular round."
              />
              <FAQItem
                question="Do you offer internships?"
                answer="Yes, we offer internship programs for university students. Internship vacancies are announced separately on our website and social media channels."
              />
              <FAQItem
                question="Is there a walk-in interview option?"
                answer="Walk-in interviews are not available. All candidates must go through the formal application and shortlisting process."
              />
            </div>

            {/* Contact Section */}
            <div style={{ maxWidth: 800, margin: '0 auto', textAlign: 'center', background: T.surface, borderRadius: T.radiusLg, border: `1px solid ${T.border}`, padding: 'clamp(24px, 4vw, 40px)' }}>
              <div style={{ fontSize: 48, marginBottom: 16, display: 'inline-flex', color: T.accentDim }}>{Icons.phone}</div>
              <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 22, color: T.textPrimary, marginBottom: 12 }}>
                Still Have Questions?
              </h3>
              <p style={{ color: T.textSec, marginBottom: 20 }}>
                Our HR team is happy to assist you with any inquiries about the application process.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 24 }}>
                <div>
                  <div style={{ fontWeight: 600, color: T.textPrimary }}>Email</div>
                  <a href="mailto:info@gpad.com.bd" style={{ color: T.accentDim, textDecoration: 'none' }}>info@gpad.com.bd</a>
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: T.textPrimary }}>Phone</div>
                  <a href="tel:+8801717087089" style={{ color: T.accentDim, textDecoration: 'none' }}>+88 01717087089</a>
                </div>
              </div>
              <Link to="/contact" className="gw-btn-primary" style={{ marginTop: 24, textDecoration: 'none', display: 'inline-flex' }}>
                Contact HR Department →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}