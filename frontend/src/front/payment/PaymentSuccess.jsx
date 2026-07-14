// src/front/payment/PaymentSuccess.jsx

import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

const PaymentSuccess = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Auto redirect to dashboard after 5 seconds
    const timer = setTimeout(() => {
      navigate('/dashboard');
    }, 5000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <>
      <Header />
      
      <main className="payment-result-page">
        <style>{`
          .payment-result-page {
            min-height: 100vh;
            padding-top: 80px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .payment-result-container {
            width: 100%;
            max-width: 480px;
            padding: 40px 20px 60px;
          }

          .payment-result-card {
            background: #ffffff;
            border-radius: 20px;
            padding: 48px 36px;
            border: 1px solid rgba(15, 42, 30, 0.08);
            box-shadow: 0 8px 40px rgba(15, 42, 30, 0.06);
            text-align: center;
          }

          .result-icon {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            background: rgba(31, 138, 76, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
          }

          .result-icon.success {
            color: #1f8a4c;
          }

          .result-title {
            font-size: 24px;
            font-weight: 800;
            color: #0f1f17;
            margin-bottom: 8px;
          }

          .result-message {
            font-size: 14px;
            color: #475a52;
            line-height: 1.6;
            margin-bottom: 24px;
          }

          .result-btn {
            display: inline-block;
            padding: 12px 32px;
            background: #b45f06;
            color: #ffffff;
            border: none;
            border-radius: 10px;
            font-family: 'Ubuntu Sans', sans-serif;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            text-decoration: none;
            transition: all 0.2s ease;
          }

          .result-btn:hover {
            background: #8e4a05;
            transform: translateY(-1px);
          }

          .result-redirect {
            margin-top: 16px;
            font-size: 13px;
            color: #7a8a82;
          }
        `}</style>

        <div className="payment-result-container">
          <div className="payment-result-card">
            <div className="result-icon success">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <h1 className="result-title">Payment Successful! 🎉</h1>
            <p className="result-message">
              Your membership payment has been completed successfully.
              You now have full access to all KUBAA features.
            </p>

            <Link to="/dashboard" className="result-btn">
              Go to Dashboard
            </Link>

            <p className="result-redirect">
              You will be redirected automatically in 5 seconds...
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default PaymentSuccess;