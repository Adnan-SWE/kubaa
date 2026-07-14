// src/front/donation/DonationFailed.jsx

import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

const DonationFailed = () => {
  const navigate = useNavigate();

  // Auto redirect to donation page after 10 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/donate');
    }, 10000);

    return () => clearTimeout(timer);
  }, [navigate]);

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
            background: rgba(179, 38, 30, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
            color: #b3261e;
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

          .result-title.failed {
            color: #b3261e;
          }

          .result-message {
            font-size: 14px;
            color: #475a52;
            line-height: 1.6;
            margin-bottom: 8px;
          }

          .result-sub-message {
            font-size: 13px;
            color: #7a8a82;
            line-height: 1.6;
            margin-bottom: 24px;
          }

          .result-actions {
            display: flex;
            gap: 12px;
            justify-content: center;
            flex-wrap: wrap;
          }

          .btn-primary {
            display: inline-block;
            padding: 12px 32px;
            background: #b45f06;
            color: #ffffff;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            text-decoration: none;
            transition: all 0.2s;
            border: none;
            cursor: pointer;
          }

          .btn-primary:hover {
            background: #8e4a05;
            transform: translateY(-1px);
          }

          .btn-secondary {
            display: inline-block;
            padding: 12px 32px;
            background: transparent;
            color: #b45f06;
            border: 1.5px solid #b45f06;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            text-decoration: none;
            transition: all 0.2s;
          }

          .btn-secondary:hover {
            background: rgba(180, 95, 6, 0.08);
          }

          .auto-redirect {
            margin-top: 20px;
            font-size: 13px;
            color: #7a8a82;
          }

          .auto-redirect span {
            font-weight: 600;
            color: #b45f06;
          }

          @media (max-width: 480px) {
            .result-card {
              padding: 32px 20px;
            }

            .result-actions {
              flex-direction: column;
            }

            .result-actions a,
            .result-actions button {
              width: 100%;
              text-align: center;
            }
          }
        `}</style>

        <div className="result-container">
          <div className="result-card">
            {/* Failed Icon */}
            <div className="result-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="12" y1="16" x2="12.01" y2="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>

            <h1 className="result-title failed">Payment Failed</h1>
            <p className="result-message">
              Your donation could not be processed at this time.
            </p>
            <p className="result-sub-message">
              This could be due to insufficient balance, network issues, 
              or payment gateway errors. Please try again.
            </p>

            <div className="result-actions">
              <Link to="/donate" className="btn-primary">
                Try Again
              </Link>
              <Link to="/" className="btn-secondary">
                Return to Home
              </Link>
            </div>

            <p className="auto-redirect">
              You will be redirected to the donation page in <span id="countdown">10</span> seconds...
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default DonationFailed;