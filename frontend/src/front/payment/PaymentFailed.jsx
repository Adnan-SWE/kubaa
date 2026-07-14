// src/front/payment/PaymentFailed.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

const PaymentFailed = () => {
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
            background: rgba(179, 38, 30, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
            color: #b3261e;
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

          .result-actions {
            display: flex;
            gap: 12px;
            justify-content: center;
          }

          .result-btn-primary {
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

          .result-btn-primary:hover {
            background: #8e4a05;
            transform: translateY(-1px);
          }

          .result-btn-secondary {
            padding: 12px 32px;
            background: transparent;
            color: #b45f06;
            border: 1.5px solid #b45f06;
            border-radius: 10px;
            font-family: 'Ubuntu Sans', sans-serif;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            text-decoration: none;
            transition: all 0.2s ease;
          }

          .result-btn-secondary:hover {
            background: rgba(180, 95, 6, 0.08);
          }
        `}</style>

        <div className="payment-result-container">
          <div className="payment-result-card">
            <div className="result-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" />
                <line x1="12" y1="16" x2="12.01" y2="16" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>

            <h1 className="result-title">Payment Failed</h1>
            <p className="result-message">
              Your payment could not be processed. This could be due to insufficient
              balance, network issues, or payment gateway errors.
            </p>

            <div className="result-actions">
              <Link to="/payment/proceed" className="result-btn-primary">
                Try Again
              </Link>
              <Link to="/dashboard" className="result-btn-secondary">
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default PaymentFailed;