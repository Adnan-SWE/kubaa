// src/front/member/MemberDashboard.jsx

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';  // ✅ Add Link import
import { useAuth } from '../../context/AuthContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { getDashboardData } from '../../api/memberApi';

const MemberDashboard = () => {
  const { isAuthenticated, isMember, member } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Redirect if not authenticated as member
    if (!isAuthenticated || !isMember) {
      navigate('/member/login');
      return;
    }

    // Fetch dashboard data
    const fetchDashboard = async () => {
      try {
        const response = await getDashboardData();
        setDashboardData(response.data);
      } catch (err) {
        console.error('Dashboard error:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [isAuthenticated, isMember, navigate]);

  if (loading) {
    return (
      <>
        <Header />
        <div className="dashboard-loading">
          <div className="spinner"></div>
          <p>Loading dashboard...</p>
        </div>
        <Footer />
      </>
    );
  }

  // Get member name safely
  const memberName = member?.name || member?.member_name || 'Member';

  return (
    <>
      <Header />
      
      <main className="member-dashboard">
        <style>{`
          .member-dashboard {
            min-height: 100vh;
            padding-top: 100px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
          }

          .dashboard-container {
            max-width: 1280px;
            margin: 0 auto;
            padding: 0 clamp(20px, 4vw, 48px) 60px;
          }

          .dashboard-header {
            margin-bottom: 32px;
          }

          .dashboard-title {
            font-size: 28px;
            font-weight: 800;
            color: #0f1f17;
            margin-bottom: 4px;
          }

          .dashboard-subtitle {
            font-size: 16px;
            color: #475a52;
          }

          .dashboard-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            margin-bottom: 32px;
          }

          .dashboard-card {
            background: #ffffff;
            border-radius: 16px;
            padding: 24px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            box-shadow: 0 2px 12px rgba(15, 42, 30, 0.04);
            transition: all 0.25s ease;
          }

          .dashboard-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(15, 42, 30, 0.08);
          }

          .dashboard-card-icon {
            font-size: 28px;
            margin-bottom: 12px;
          }

          .dashboard-card-number {
            font-size: 28px;
            font-weight: 800;
            color: #0f1f17;
          }

          .dashboard-card-label {
            font-size: 13px;
            color: #7a8a82;
            font-weight: 500;
          }

          .dashboard-card-link {
            display: inline-block;
            margin-top: 12px;
            color: #b45f06;
            font-weight: 600;
            font-size: 13px;
            text-decoration: none;
          }

          .dashboard-card-link:hover {
            text-decoration: underline;
          }

          .dashboard-section-title {
            font-size: 18px;
            font-weight: 700;
            color: #0f1f17;
            margin-bottom: 16px;
          }

          .dashboard-payments {
            background: #ffffff;
            border-radius: 16px;
            padding: 24px;
            border: 1px solid rgba(15, 42, 30, 0.06);
          }

          .payment-row {
            display: flex;
            justify-content: space-between;
            padding: 12px 0;
            border-bottom: 1px solid rgba(15, 42, 30, 0.06);
            align-items: center;
            color: black;
          }

          .payment-row:last-child {
            border-bottom: none;
          }

          .payment-amount {
            font-weight: 700;
            color: #0f1f17;
          }

          .payment-status {
            padding: 2px 10px;
            border-radius: 100px;
            font-size: 12px;
            font-weight: 600;
          }

          .payment-status-completed {
            background: rgba(31, 138, 76, 0.1);
            color: #1f8a4c;
          }

          .payment-status-pending {
            background: rgba(180, 95, 6, 0.1);
            color: #b45f06;
          }

          .payment-status-failed {
            background: rgba(179, 38, 30, 0.1);
            color: #b3261e;
          }

          .payment-status-cancelled {
            background: rgba(108, 117, 125, 0.1);
            color: #6c757d;
          }

          @media (max-width: 768px) {
            .dashboard-grid {
              grid-template-columns: 1fr 1fr;
            }
          }

          @media (max-width: 480px) {
            .dashboard-grid {
              grid-template-columns: 1fr;
            }
          }

          .spinner {
            width: 40px;
            height: 40px;
            border: 3px solid rgba(180, 95, 6, 0.2);
            border-radius: 50%;
            border-top-color: #b45f06;
            animation: spin 0.8s linear infinite;
            margin: 0 auto;
          }

          @keyframes spin {
            to { transform: rotate(360deg); }
          }

          .dashboard-loading {
            min-height: 60vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 16px;
            padding-top: 100px;
          }

          .dashboard-error {
            background: #fff5f5;
            border: 1px solid #f5c6cb;
            color: #dc3545;
            padding: 16px 20px;
            border-radius: 12px;
            margin-bottom: 20px;
          }

          .no-payments {
            color: #7a8a82;
            text-align: center;
            padding: 20px 0;
          }
        `}</style>

        <div className="dashboard-container">
          {/* Header */}
          <div className="dashboard-header">
            <h1 className="dashboard-title">
              Welcome back, {memberName}! 👋
            </h1>
            <p className="dashboard-subtitle">
              Here's an overview of your KUBAA membership
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="dashboard-error">
              ⚠️ {error}
            </div>
          )}

          {/* Stats Grid */}
          <div className="dashboard-grid">
            <div className="dashboard-card">
              <div className="dashboard-card-icon">🏅</div>
              <div className="dashboard-card-number">
                {dashboardData?.membership?.status || 'N/A'}
              </div>
              <div className="dashboard-card-label">Membership Status</div>
              <Link to="/member/membership" className="dashboard-card-link">
                View Details →
              </Link>
            </div>

            <div className="dashboard-card">
              <div className="dashboard-card-icon">📄</div>
              <div className="dashboard-card-number">
                {dashboardData?.stats?.publications_count || 0}
              </div>
              <div className="dashboard-card-label">Publications</div>
              <Link to="/member/publications" className="dashboard-card-link">
                Manage Publications →
              </Link>
            </div>

            <div className="dashboard-card">
              <div className="dashboard-card-icon">💳</div>
              <div className="dashboard-card-number">
                {dashboardData?.stats?.completed_payments || 0}
              </div>
              <div className="dashboard-card-label">Payments</div>
              <Link to="/member/payments" className="dashboard-card-link">
                View History →
              </Link>
            </div>
          </div>

          {/* Recent Payments */}
          <div className="dashboard-section-title">Recent Payments</div>
          <div className="dashboard-payments">
            {dashboardData?.recent_payments?.length > 0 ? (
              dashboardData.recent_payments.map((payment, index) => (
                <div key={index} className="payment-row">
                  <span>{payment.date}</span>
                  <span>{payment.type}</span>
                  <span className="payment-amount">BDT {payment.amount}</span>
                  <span className={`payment-status payment-status-${payment.status.toLowerCase()}`}>
                    {payment.status}
                  </span>
                </div>
              ))
            ) : (
              <p className="no-payments">
                No payment history found.
              </p>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default MemberDashboard;