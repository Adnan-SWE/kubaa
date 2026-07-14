// src/front/donation/DonationSuccess.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

const DonationSuccess = () => {
  return (
    <>
      <Header />
      <main className="donation-result-page">
        <style>{`
          .donation-result-page {
            min-height: 100vh;
            padding-top: 100px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .result-container {
            max-width: 560px;
            margin: 0 auto;
            padding: 0 20px 60px;
          }

          .result-card {
            background: #ffffff;
            border-radius: 20px;
            padding: 48px 36px;
            text-align: center;
            border: 1px solid rgba(15, 42, 30, 0.06);
            box-shadow: 0 4px 20px rgba(15, 42, 30, 0.06);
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
            color: #1f8a4c;
          }

          .result-icon svg {
            width: 40px;
            height: 40px;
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
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            text-decoration: none;
            transition: all 0.2s;
          }

          .result-btn:hover {
            background: #8e4a05;
            transform: translateY(-1px);
          }
        `}</style>

        <div className="result-container">
          <div className="result-card">
            <div className="result-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <h1 className="result-title">Thank You for Your Donation! 🎉</h1>
            <p className="result-message">
              Your generous contribution has been received successfully.
              Your support helps us serve the alumni community better.
            </p>

            <Link to="/" className="result-btn">
              Return to Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default DonationSuccess;