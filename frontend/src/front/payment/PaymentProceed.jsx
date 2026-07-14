// src/front/payment/PaymentProceed.jsx

import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { initiatePayment } from '../../api/paymentApi';

const PaymentProceed = () => {
  console.log('✅ PaymentProceed component mounted!');
  
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, isAuthenticated, isMember, refreshMember, member } = useAuth();
  
  console.log('🔍 Auth State:', { 
    isAuthenticated, 
    isMember, 
    currentUser,
    member,
    hasMembership: !!currentUser?.membership,
    membershipStatus: currentUser?.membership?.status_code
  });

  const [paymentData, setPaymentData] = useState({
    membership_type: 99,
    amount: 0,
    type: 'new_registration',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [membershipStatus, setMembershipStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  // Get data from navigation state
  const { message, type: redirectType } = location.state || {
    message: 'Please complete your membership payment to activate your account.',
    type: 'new_registration',
  };

  // ─── Load Data ──────────────────────────────────────────────────────────

  useEffect(() => {
    const loadData = async () => {
      console.log('🔍 Loading data...');
      
      if (!isAuthenticated || !isMember) {
        console.log('⛔ Not authenticated, redirecting to login...');
        navigate('/member/login');
        return;
      }

      // ✅ Try to get membership from currentUser or member
      let membershipData = currentUser?.membership || member?.membership || {};
      
      // If still empty, try to refresh
      if (Object.keys(membershipData).length === 0) {
        console.log('⚠️ No membership data, refreshing...');
        try {
          const refreshed = await refreshMember();
          if (refreshed) {
            membershipData = refreshed.membership || {};
            console.log('✅ Refreshed membership data:', membershipData);
          }
        } catch (error) {
          console.error('Failed to refresh:', error);
        }
      }
      
      const statusCode = membershipData.status_code ?? membershipData.status;
      console.log('📊 Membership Status Code:', statusCode);
      
      if (statusCode !== undefined && statusCode !== null) {
        setMembershipStatus(statusCode);
        
        if (statusCode === 1) {
          console.log('✅ Already active, redirecting to dashboard...');
          navigate('/member/dashboard');
          return;
        }
        
        if (statusCode === -1) {
          setPaymentData(prev => ({
            ...prev,
            amount: 1000,
            type: 'new_registration',
          }));
        } else if (statusCode === 0) {
          setPaymentData(prev => ({
            ...prev,
            amount: 500,
            type: 'renewal',
          }));
        }
      } else {
        console.warn('⚠️ No valid membership status found');
        // ✅ Fallback: Check if user exists but no membership
        if (currentUser?.id) {
          // Try to get from API directly
          try {
            const response = await memberAuthApi.getCurrentUser();
            if (response.success && response.data?.membership) {
              const status = response.data.membership.status_code;
              setMembershipStatus(status);
              // ... set amounts
            }
          } catch (err) {
            console.error('Failed to fetch membership:', err);
          }
        }
      }
      
      setLoading(false);
    };
    
    loadData();
  }, [isAuthenticated, isMember, currentUser, member, navigate, refreshMember]);

  // ─── Refresh Member Data ──────────────────────────────────────────────

  const refreshMemberData = async () => {
    try {
      const refreshed = await refreshMember();
      if (refreshed) {
        console.log('✅ Refreshed member data:', refreshed);
        // The refresh will trigger the useEffect again
      }
    } catch (error) {
      console.error('Failed to refresh member data:', error);
      setError('Failed to load membership data. Please try again.');
    }
  };

  // ─── Handle Payment Initiation ─────────────────────────────────────────

  const handlePayment = async () => {
      setIsLoading(true);
      setError('');

      try {
          const result = await initiatePayment({
              membership_type: paymentData.membership_type,
          });

          if (result.success) {
              // ✅ Use the redirect_url (which is now GatewayPageURL)
              const redirectUrl = result.data?.redirect_url;
              
              if (redirectUrl) {
                  window.location.href = redirectUrl;
              } else {
                  setError('Payment URL not received. Please try again.');
              }
          } else {
              setError(result.message || 'Payment initiation failed');
          }
      } catch (err) {
          console.error('Payment initiation error:', err);
          const message = err.response?.data?.message || 'Payment initiation failed. Please try again.';
          setError(message);
      } finally {
          setIsLoading(false);
      }
  };

  // ─── Membership Type Change ────────────────────────────────────────────

  const handleMembershipTypeChange = (type) => {
    setPaymentData(prev => ({
      ...prev,
      membership_type: type,
      amount: type === 100 ? 10000 : (paymentData.type === 'new_registration' ? 1000 : 500),
    }));
  };

  // ─── Loading State ─────────────────────────────────────────────────────

  if (membershipStatus === null) {
    return (
      <>
        <Header />
        <div className="payment-loading">
          <div className="spinner"></div>
          <p>Loading your membership information...</p>
          {error && <p style={{ color: '#dc3545', marginTop: '12px' }}>{error}</p>}
          <button 
            onClick={refreshMemberData}
            style={{
              marginTop: '16px',
              padding: '10px 24px',
              background: '#b45f06',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
            }}
          >
            Retry
          </button>
        </div>
        <Footer />
      </>
    );
  }

  // ─── If Already Active ─────────────────────────────────────────────────

  if (membershipStatus === 1) {
    return (
      <>
        <Header />
        <div className="payment-container">
          <div className="payment-card">
            <div className="payment-header">
              <div className="payment-icon success">✅</div>
              <h1>Membership Active</h1>
              <p>Your membership is already active. You don't need to make a payment.</p>
            </div>
            <button className="payment-btn" onClick={() => navigate('/member/dashboard')}>
              Go to Dashboard
            </button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  // ─── Main Render ───────────────────────────────────────────────────────

  const isNewRegistration = paymentData.type === 'new_registration';
  const title = isNewRegistration ? 'Complete Your Registration' : 'Renew Your Membership';
  const icon = isNewRegistration ? '🎓' : '🔄';

  return (
    <>
      <Header />
      
      <main className="payment-proceed-page">
        <style>{`
          .payment-proceed-page {
            min-height: 100vh;
            padding-top: 100px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
          }

          .payment-container {
            max-width: 560px;
            margin: 0 auto;
            padding: 0 20px 60px;
          }

          .payment-card {
            background: #ffffff;
            border-radius: 20px;
            padding: 40px 36px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            box-shadow: 0 4px 20px rgba(15, 42, 30, 0.06);
          }

          .payment-header {
            text-align: center;
            margin-bottom: 32px;
          }

          .payment-icon {
            font-size: 48px;
            margin-bottom: 12px;
          }

          .payment-icon.success {
            font-size: 48px;
          }

          .payment-header h1 {
            font-size: 24px;
            font-weight: 800;
            color: #0f1f17;
            margin: 0 0 8px;
          }

          .payment-header p {
            font-size: 14px;
            color: #475a52;
            line-height: 1.6;
          }

          .payment-error {
            padding: 12px 16px;
            background: rgba(179, 38, 30, 0.1);
            border: 1px solid #b3261e;
            color: #b3261e;
            border-radius: 8px;
            font-size: 14px;
            margin-bottom: 20px;
          }

          .payment-details {
            background: #f6f9f7;
            border-radius: 12px;
            padding: 20px 24px;
            margin-bottom: 24px;
          }

          .payment-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid rgba(15, 42, 30, 0.06);
          }

          .payment-row:last-child {
            border-bottom: none;
          }

          .payment-row span {
            font-size: 14px;
            color: #475a52;
          }

          .payment-row strong {
            font-size: 14px;
            color: #0f1f17;
            font-weight: 600;
          }

          .payment-row .amount {
            font-size: 18px;
            font-weight: 800;
            color: #b45f06;
          }

          .status-pending {
            color: #b45f06;
            font-weight: 600;
          }

          .membership-options {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 24px;
          }

          .membership-option {
            padding: 16px;
            border: 2px solid #dce3e0;
            border-radius: 12px;
            text-align: center;
            cursor: pointer;
            transition: all 0.2s;
          }

          .membership-option:hover {
            border-color: rgba(180, 95, 6, 0.3);
          }

          .membership-option.selected {
            border-color: #b45f06;
            background: rgba(180, 95, 6, 0.05);
          }

          .membership-option .option-icon {
            font-size: 24px;
            margin-bottom: 4px;
          }

          .membership-option .option-title {
            font-size: 14px;
            font-weight: 600;
            color: #0f1f17;
          }

          .membership-option .option-price {
            font-size: 13px;
            color: #7a8a82;
          }

          .membership-option .option-badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 100px;
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            background: #b45f06;
            color: #ffffff;
            margin-top: 4px;
          }

          .payment-btn {
            width: 100%;
            padding: 14px 24px;
            background: #b45f06;
            color: #ffffff;
            border: none;
            border-radius: 10px;
            font-family: 'Ubuntu Sans', sans-serif;
            font-size: 15px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
            min-height: 50px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
          }

          .payment-btn:hover:not(:disabled) {
            background: #8e4a05;
            transform: translateY(-1px);
            box-shadow: 0 6px 20px rgba(180, 95, 6, 0.25);
          }

          .payment-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .payment-btn .spinner-small {
            display: inline-block;
            width: 18px;
            height: 18px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            border-top-color: #ffffff;
            animation: spin 0.6s linear infinite;
          }

          @keyframes spin {
            to { transform: rotate(360deg); }
          }

          .payment-footer {
            margin-top: 20px;
            text-align: center;
          }

          .back-link {
            font-size: 14px;
            color: #b45f06;
            text-decoration: none;
            font-weight: 500;
          }

          .back-link:hover {
            text-decoration: underline;
          }

          .payment-methods {
            display: flex;
            gap: 16px;
            justify-content: center;
            margin: 16px 0;
          }

          .payment-method {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            background: #f6f9f7;
            border-radius: 8px;
            font-size: 13px;
            color: #475a52;
          }

          .payment-loading {
            min-height: 60vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 16px;
            padding-top: 80px;
          }

          .spinner {
            width: 40px;
            height: 40px;
            border: 3px solid rgba(180, 95, 6, 0.2);
            border-radius: 50%;
            border-top-color: #b45f06;
            animation: spin 0.8s linear infinite;
          }

          .payment-notice {
            font-size: 13px;
            color: #7a8a82;
            text-align: center;
            margin-top: 16px;
            padding: 12px;
            background: rgba(180, 95, 6, 0.05);
            border-radius: 8px;
          }

          @media (max-width: 768px) {
            .payment-card {
              padding: 28px 20px;
            }

            .membership-options {
              grid-template-columns: 1fr;
            }

            .payment-methods {
              flex-wrap: wrap;
            }
          }

          @media (max-width: 480px) {
            .payment-container {
              padding: 20px 12px 40px;
            }

            .payment-card {
              padding: 20px 16px;
            }

            .payment-header h1 {
              font-size: 20px;
            }

            .payment-row {
              flex-direction: column;
              gap: 4px;
            }

            .payment-row strong {
              text-align: left;
            }
          }
        `}</style>

        <div className="payment-container">
          <div className="payment-card">
            <div className="payment-header">
              <div className="payment-icon">{icon}</div>
              <h1>{title}</h1>
              <p>{message}</p>
            </div>

            {error && (
              <div className="payment-error">
                ⚠️ {error}
              </div>
            )}

            {/* Membership Options */}
            <div className="membership-options">
              <div 
                className={`membership-option ${paymentData.membership_type === 99 ? 'selected' : ''}`}
                onClick={() => handleMembershipTypeChange(99)}
              >
                <div className="option-icon">📅</div>
                <div className="option-title">Yearly</div>
                <div className="option-price">BDT {isNewRegistration ? '1,000' : '500'}</div>
                <div className="option-badge">Renewable</div>
              </div>
              <div 
                className={`membership-option ${paymentData.membership_type === 100 ? 'selected' : ''}`}
                onClick={() => handleMembershipTypeChange(100)}
              >
                <div className="option-icon">👑</div>
                <div className="option-title">Lifetime</div>
                <div className="option-price">BDT 10,000</div>
                <div className="option-badge">One Time</div>
              </div>
            </div>

            {/* Payment Details */}
            <div className="payment-details">
              <div className="payment-row">
                <span>Membership Type</span>
                <strong>{paymentData.membership_type === 99 ? 'Yearly Membership' : 'Lifetime Membership'}</strong>
              </div>
              <div className="payment-row">
                <span>Payment Type</span>
                <strong>{isNewRegistration ? 'New Registration' : 'Renewal'}</strong>
              </div>
              <div className="payment-row">
                <span>Status</span>
                <span className="status-pending">Pending Payment</span>
              </div>
              <div className="payment-row">
                <span>Total Amount</span>
                <strong className="amount">BDT {paymentData.amount.toLocaleString()}</strong>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="payment-methods">
              <span className="payment-method">
                <span>💳</span> Card
              </span>
              <span className="payment-method">
                <span>🏦</span> Bank
              </span>
              <span className="payment-method">
                <span>📱</span> Mobile
              </span>
            </div>

            <button
              className="payment-btn"
              onClick={handlePayment}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner-small"></span>
                  Processing...
                </>
              ) : (
                `Pay BDT ${paymentData.amount.toLocaleString()}`
              )}
            </button>

            <div className="payment-notice">
              🔒 Secure payment via SSL Commerz. Your information is safe.
            </div>

            <div className="payment-footer">
              <Link to="/member/dashboard" className="back-link">
                ← Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default PaymentProceed;