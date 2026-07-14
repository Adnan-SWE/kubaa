// src/front/VacancyList.jsx
import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { T, GlobalStyles } from '../styles/designTokens';

/* ─── Reusable SVG Icons (matching Projects.jsx style) ──────────────────── */
const IconContext = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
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
  calendar: (
    <IconContext>
      <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.6" fill="none"/>
      <path d="M3 10H21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M8 2V6M16 2V6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </IconContext>
  ),
  users: (
    <IconContext>
      <path d="M17 21V19C17 16.8 15.2 15 13 15H5C2.8 15 1 16.8 1 19V21" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="1.6" fill="none"/>
      <path d="M23 21V19C22.6 16.5 20.8 15 18 15" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      <path d="M16 3.5C17.9 3.5 19.5 5.1 19.5 7C19.5 8.9 17.9 10.5 16 10.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
    </IconContext>
  ),
  emptyFolder: (
    <IconContext size={48}>
      <path d="M4 4H10L12 6H20C21.1 6 22 6.9 22 8V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      <path d="M8 14H16M12 10V18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </IconContext>
  ),
  contact: (
    <IconContext>
      <path d="M22 16.9V19C22 20.1 21.1 21 20 21H4C2.9 21 2 20.1 2 19V16.9" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      <path d="M12 13C9.8 13 8 11.2 8 9V5C8 2.8 9.8 1 12 1C14.2 1 16 2.8 16 5V9C16 11.2 14.2 13 12 13Z" stroke="currentColor" strokeWidth="1.6" fill="none"/>
      <path d="M22 21V15C22 11.7 19.3 9 16 9" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      <path d="M2 21V15C2 11.7 4.7 9 8 9" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
    </IconContext>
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

function CardSkeleton() {
  return (
    <div className="gw-card" style={{ padding: '24px' }}>
      <div className="gw-skeleton" style={{ width: '70%', height: 24, marginBottom: 16 }} />
      <div className="gw-skeleton" style={{ width: '40%', height: 16, marginBottom: 12 }} />
      <div className="gw-skeleton" style={{ width: '60%', height: 14, marginBottom: 20 }} />
      <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <div className="gw-skeleton" style={{ width: 100, height: 40, borderRadius: 10 }} />
        <div className="gw-skeleton" style={{ width: 100, height: 40, borderRadius: 10 }} />
      </div>
    </div>
  );
}

function VacancyCard({ circular }) {
  const deadline = circular.deadline ? new Date(circular.deadline).toLocaleDateString() : 'Not specified';

  return (
    <div className="gw-card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '24px', flex: 1 }}>
        <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: '1.35rem', color: T.textPrimary, marginBottom: 8 }}>
          {circular.position}
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 16, fontSize: 13, color: T.textMuted }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {Icons.users}
            Vacancy: {circular.vacancy || 'Not specified'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {Icons.calendar}
            Deadline: {deadline}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {Icons.briefcase}
            Status: {circular.employee_status || 'Full-time'}
          </span>
        </div>
        <p style={{ fontSize: 14, color: T.textSec, lineHeight: 1.6, marginBottom: 20 }}>
          {circular.requirement ? circular.requirement.substring(0, 120) : 'View details for complete job description and requirements.'}
          {circular.requirement?.length > 120 ? '...' : ''}
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to={`/careers/job-circular/${circular.id}`} className="gw-btn-outline" style={{ textDecoration: 'none' }}>
            View Details →
          </Link>
          <Link to="/careers/how-to-apply" className="gw-btn-primary" style={{ textDecoration: 'none' }}>
            Apply Now
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VacancyList() {
  const [page, setPage] = useState(1);
  const { data, loading, error } = useFetch('/public/circulars', `per_page=9&page=${page}`);
  const ref = useReveal();

  const circulars = data?.data || [];
  const meta = data?.meta || {};
  const totalPages = meta.last_page || 1;

  useEffect(() => {
    document.title = 'Vacancy List | GPAD';
    window.scrollTo(0, 0);
  }, []);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <GlobalStyles />
      <div style={{ background: T.bg, minHeight: '60vh' }}>
        <div className="gw-container" style={{ paddingTop: 'clamp(90px, 6vw, 80px)', paddingBottom: 'clamp(48px, 6vw, 80px)' }}>

          {error && (
            <div style={{ textAlign: 'center', padding: 48, color: T.textMuted }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
              <p>Unable to load vacancies. Please try again later.</p>
            </div>
          )}

          {loading && !circulars.length && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
              {[...Array(6)].map((_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          )}

          {!loading && circulars.length === 0 && !error && (
            <div style={{ textAlign: 'center', padding: 64, background: T.surface, borderRadius: T.radiusLg, border: `1px solid ${T.border}` }}>
              <div style={{ fontSize: 64, marginBottom: 20, color: T.textMuted, display: 'inline-block' }}>
                {Icons.emptyFolder}
              </div>
              <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 22, color: T.textPrimary, marginBottom: 10 }}>
                No Open Positions
              </h3>
              <p style={{ color: T.textSec }}>
                There are currently no vacancies. Please check back later or follow us on social media for updates.
              </p>
              <Link to="/contact" className="gw-btn-primary" style={{ marginTop: 20, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {Icons.contact}
                Contact Us
              </Link>
            </div>
          )}

          {!loading && circulars.length > 0 && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 28 }}>
                {circulars.map((circular) => (
                  <VacancyCard key={circular.id} circular={circular} />
                ))}
              </div>

              {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 48, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                    className="gw-btn-outline"
                    style={{ opacity: page === 1 ? 0.5 : 1, cursor: page === 1 ? 'not-allowed' : 'pointer' }}
                  >
                    ← Previous
                  </button>
                  <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0 20px', fontFamily: T.fontDisplay, fontWeight: 500 }}>
                    Page {page} of {totalPages}
                  </span>
                  <button
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page === totalPages}
                    className="gw-btn-outline"
                    style={{ opacity: page === totalPages ? 0.5 : 1, cursor: page === totalPages ? 'not-allowed' : 'pointer' }}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}