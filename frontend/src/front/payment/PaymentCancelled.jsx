// src/front/payment/PaymentCancelled.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

const PaymentCancelled = () => {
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
            background: rgba(255, 193, 7, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
            color: #ffc107;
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
                <path d="M12 2v4M12 22v-4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M22 12h-4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>

            <h1 className="result-title">Payment Cancelled</h1>
            <p className="result-message">
              You have cancelled the payment process. You can try again anytime
              when you're ready to complete your membership.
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

export default PaymentCancelled;