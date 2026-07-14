// src/front/auth/RegistrationSuccess.jsx

import React, { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

const RegistrationSuccess = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const { name, email, member_id } = location.state || { 
    name: 'Member', 
    email: '',
    member_id: null
  };

  useEffect(() => {
    if (!location.state) {
      navigate('/');
    }
  }, [location.state, navigate]);

  return (
    <>
      <Header />
      
      <main className="registration-success-page">
        <style>{`
          .registration-success-page {
            min-height: 100vh;
            padding-top: 80px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .success-container {
            width: 100%;
            max-width: 560px;
            padding: 40px 20px 60px;
          }

          .success-card {
            background: #ffffff;
            border-radius: 20px;
            padding: 48px 40px;
            border: 1px solid rgba(15, 42, 30, 0.08);
            box-shadow: 0 8px 40px rgba(15, 42, 30, 0.06);
            text-align: center;
          }

          .success-icon {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            background: rgba(31, 138, 76, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
          }

          .success-icon svg {
            color: #1f8a4c;
          }

          .success-title {
            font-size: 28px;
            font-weight: 800;
            color: #0f1f17;
            margin-bottom: 8px;
          }

          .success-subtitle {
            font-size: 16px;
            color: #475a52;
            margin-bottom: 24px;
          }

          .success-message {
            background: #f6f9f7;
            border-radius: 12px;
            padding: 20px 24px;
            text-align: left;
            margin-bottom: 24px;
          }

          .success-message p {
            font-size: 14px;
            color: #475a52;
            line-height: 1.6;
            margin-bottom: 8px;
          }

          .success-message p:last-child {
            margin-bottom: 0;
          }

          .success-message strong {
            color: #0f1f17;
          }

          .success-steps {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 12px;
            margin-bottom: 28px;
          }

          .step-item {
            padding: 16px 12px;
            background: #f6f9f7;
            border-radius: 12px;
            text-align: center;
          }

          .step-number {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: #b45f06;
            color: #ffffff;
            font-size: 13px;
            font-weight: 700;
            margin-bottom: 8px;
          }

          .step-label {
            font-size: 12px;
            color: #475a52;
            font-weight: 500;
          }

          .btn-primary {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 14px 32px;
            background: #b45f06;
            color: #ffffff;
            font-family: 'Ubuntu Sans', sans-serif;
            font-weight: 600;
            font-size: 15px;
            border-radius: 10px;
            border: none;
            cursor: pointer;
            text-decoration: none;
            transition: all 0.2s ease;
            min-height: 48px;
            width: 100%;
          }

          .btn-primary:hover {
            background: #8e4a05;
            transform: translateY(-1px);
            box-shadow: 0 6px 20px rgba(180, 95, 6, 0.25);
          }

          .btn-secondary {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 14px 32px;
            background: transparent;
            color: #b45f06;
            font-family: 'Ubuntu Sans', sans-serif;
            font-weight: 600;
            font-size: 15px;
            border-radius: 10px;
            border: 1.5px solid #b45f06;
            cursor: pointer;
            text-decoration: none;
            transition: all 0.2s ease;
            min-height: 48px;
            width: 100%;
          }

          .btn-secondary:hover {
            background: rgba(180, 95, 6, 0.08);
          }

          .btn-group {
            display: flex;
            flex-direction: column;
            gap: 12px;
          }

          .info-text {
            margin-top: 20px;
            font-size: 12px;
            color: #7a8a82;
            line-height: 1.6;
          }

          @media (max-width: 768px) {
            .success-card {
              padding: 32px 24px;
            }

            .success-title {
              font-size: 24px;
            }

            .success-steps {
              grid-template-columns: 1fr;
            }
          }

          @media (max-width: 480px) {
            .success-container {
              padding: 20px 12px 40px;
            }

            .success-card {
              padding: 24px 16px;
            }

            .success-title {
              font-size: 22px;
            }
          }
        `}</style>

        <div className="success-container">
          <div className="success-card">
            {/* Success Icon */}
            <div className="success-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            {/* Title */}
            <h1 className="success-title">
              Registration Successful! 🎉
            </h1>
            <p className="success-subtitle">
              Welcome to KUBAA, <strong>{name}</strong>!
            </p>

            {/* ✅ Updated Messages - No Email Verification */}
            <div className="success-message">
              <p>
                <strong>✅ Registration Submitted Successfully</strong> — Your account has been created.
              </p>
              <p>
                <strong>⏳ Pending Approval</strong> — Your registration is pending administrator approval. You will receive an email once approved.
              </p>
              <p>
                <strong>💳 Membership Payment</strong> — After approval, you will need to complete membership payment to activate your account.
              </p>
            </div>

            {/* Steps */}
            <div className="success-steps">
              <div className="step-item">
                <div className="step-number">1</div>
                <div className="step-label">Create Account</div>
              </div>
              <div className="step-item">
                <div className="step-number">2</div>
                <div className="step-label">Admin Approval</div>
              </div>
              <div className="step-item">
                <div className="step-number">3</div>
                <div className="step-label">Payment &amp; Activate</div>
              </div>
            </div>

            {/* Actions */}
            <div className="btn-group">
              <Link to="/member/login" className="btn-primary">
                Go to Login
              </Link>
              <Link to="/" className="btn-secondary">
                Return to Home
              </Link>
            </div>

            {/* ✅ Updated Info Text - No Email Verification */}
            <p className="info-text">
              You will receive an email notification once your account is approved by the admin.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default RegistrationSuccess;