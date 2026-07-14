// src/front/donation/DonationCancelled.jsx

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';

const DonationCancelled = () => {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(10);

  // Auto redirect to donation page after 10 seconds with countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate('/donate');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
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
            background: rgba(255, 193, 7, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
            color: #ffc107;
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

          .result-title.cancelled {
            color: #ffc107;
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

          .cancelled-note {
            margin-top: 16px;
            padding: 12px 16px;
            background: rgba(255, 193, 7, 0.05);
            border-radius: 8px;
            font-size: 12px;
            color: #7a8a82;
            border: 1px solid rgba(255, 193, 7, 0.15);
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
            {/* Cancelled Icon */}
            <div className="result-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 2v4M12 22v-4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M22 12h-4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>

            <h1 className="result-title cancelled">Payment Cancelled</h1>
            <p className="result-message">
              You have cancelled the donation process.
            </p>
            <p className="result-sub-message">
              No charges have been made to your account. 
              You can try again whenever you're ready.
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
              You will be redirected to the donation page in <span>{countdown}</span> seconds...
            </p>

            <div className="cancelled-note">
              💡 Your donation information has not been saved. 
              If you need assistance, please contact us.
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default DonationCancelled;