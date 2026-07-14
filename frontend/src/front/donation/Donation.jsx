// src/front/donation/Donation.jsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { initiateDonation } from '../../api/donationApi';

const Donation = () => {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    donation_dname: '',
    donation_demail: '',
    donation_dphone: '',
    donation_ammount: '',
  });
  
  const [selectedAmount, setSelectedAmount] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const presetAmounts = [500, 1000, 2000, 5000, 10000];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setSelectedAmount(null);
    setErrors(prev => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const handlePresetAmount = (amount) => {
    setSelectedAmount(amount);
    setFormData(prev => ({ ...prev, donation_ammount: amount.toString() }));
    setErrors(prev => ({ ...prev, donation_ammount: '' }));
    setApiError('');
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.donation_dname.trim()) {
      newErrors.donation_dname = 'Name is required';
    }
    if (!formData.donation_demail.trim()) {
      newErrors.donation_demail = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.donation_demail)) {
      newErrors.donation_demail = 'Invalid email format';
    }
    if (!formData.donation_dphone.trim()) {
      newErrors.donation_dphone = 'Phone number is required';
    }
    if (!formData.donation_ammount || parseFloat(formData.donation_ammount) <= 0) {
      newErrors.donation_ammount = 'Please enter a valid donation amount';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    setLoading(true);
    setApiError('');

    try {
      const result = await initiateDonation(formData);
      
      if (result.success) {
        const redirectUrl = result.data.redirect_url;
        if (redirectUrl) {
          window.location.href = redirectUrl;
        } else {
          setApiError('Payment URL not received. Please try again.');
        }
      } else {
        setApiError(result.message || 'Donation initiation failed');
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Donation initiation failed. Please try again.';
      setApiError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      
      <main className="donation-page">
        <style>{`
          .donation-page {
            min-height: 100vh;
            padding-top: 100px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
          }

          .donation-container {
            max-width: 640px;
            margin: 0 auto;
            padding: 0 20px 60px;
          }

          /* ── Hero Section ─────────────────────────────────────────────── */
          .donation-hero {
            text-align: center;
            margin-bottom: 40px;
          }

          .donation-hero-icon {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            background: rgba(180, 95, 6, 0.08);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 16px;
            font-size: 36px;
          }

          .donation-hero h1 {
            font-size: 32px;
            font-weight: 800;
            color: #0f1f17;
            margin-bottom: 8px;
          }

          .donation-hero h1 span {
            color: #b45f06;
          }

          .donation-hero p {
            color: #475a52;
            font-size: 15px;
            line-height: 1.6;
            max-width: 480px;
            margin: 0 auto;
          }

          /* ── Card ────────────────────────────────────────────────────── */
          .donation-card {
            background: #ffffff;
            border-radius: 24px;
            padding: 44px 40px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            box-shadow: 0 4px 24px rgba(15, 42, 30, 0.06);
            transition: border-color 0.25s, box-shadow 0.25s;
          }

          .donation-card:hover {
            border-color: rgba(180, 95, 6, 0.15);
            box-shadow: 0 8px 32px rgba(15, 42, 30, 0.08);
          }

          /* ── Preset Amounts ───────────────────────────────────────────── */
          .preset-amounts {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 10px;
            margin-bottom: 20px;
          }

          .preset-btn {
            padding: 12px 8px;
            border: 2px solid #e8edf0;
            border-radius: 12px;
            background: #ffffff;
            font-family: 'Ubuntu Sans', sans-serif;
            font-size: 15px;
            font-weight: 700;
            color: #475a52;
            cursor: pointer;
            transition: all 0.2s;
            text-align: center;
          }

          .preset-btn:hover {
            border-color: rgba(180, 95, 6, 0.3);
            background: rgba(180, 95, 6, 0.03);
          }

          .preset-btn.active {
            border-color: #b45f06;
            background: rgba(180, 95, 6, 0.06);
            color: #b45f06;
            box-shadow: 0 0 0 3px rgba(180, 95, 6, 0.08);
          }

          .preset-btn .currency {
            font-size: 11px;
            font-weight: 600;
            color: #7a8a82;
          }

          .preset-btn.active .currency {
            color: #b45f06;
          }

          .custom-amount-label {
            font-size: 13px;
            font-weight: 600;
            color: #0f1f17;
            margin-bottom: 6px;
            display: block;
          }

          /* ── Form Elements ───────────────────────────────────────────── */
          .form-group {
            margin-bottom: 20px;
          }

          .form-group label {
            display: block;
            font-size: 13px;
            font-weight: 600;
            color: #0f1f17;
            margin-bottom: 6px;
          }

          .form-group label .required {
            color: #dc3545;
          }

          .form-group .input-wrapper {
            position: relative;
          }

          .form-group .input-icon {
            position: absolute;
            left: 14px;
            top: 50%;
            transform: translateY(-50%);
            color: #7a8a82;
            font-size: 16px;
            pointer-events: none;
          }

          .form-group input {
            width: 100%;
            padding: 12px 14px 12px 44px;
            border: 1.5px solid #dce3e0;
            border-radius: 12px;
            font-size: 14px;
            font-family: 'Ubuntu Sans', sans-serif;
            transition: all 0.2s;
            background: #fafbfb;
            color: #0f1f17;
          }

          .form-group input:focus {
            outline: none;
            border-color: #b45f06;
            background: #ffffff;
            box-shadow: 0 0 0 4px rgba(180, 95, 6, 0.08);
          }

          .form-group input.error {
            border-color: #dc3545;
            background: #fff5f5;
          }

          .form-group input:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .form-group input::placeholder {
            color: #a8b5b0;
          }

          .field-error {
            font-size: 12px;
            color: #dc3545;
            margin-top: 4px;
            display: block;
          }

          .field-hint {
            font-size: 12px;
            color: #7a8a82;
            margin-top: 2px;
            display: block;
          }

          /* ── Form Row ─────────────────────────────────────────────────── */
          .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
          }

          /* ─── Amount Input ─────────────────────────────────────────────── */
          .amount-input-wrapper {
            position: relative;
          }

          .amount-input-wrapper .currency-symbol {
            position: absolute;
            left: 14px;
            top: 50%;
            transform: translateY(-50%);
            font-size: 16px;
            font-weight: 700;
            color: #0f1f17;
            pointer-events: none;
          }

          .amount-input-wrapper input {
            padding-left: 36px;
          }

          /* ── Donation Note ────────────────────────────────────────────── */
          .donation-note {
            padding: 14px 18px;
            background: rgba(180, 95, 6, 0.04);
            border-radius: 12px;
            border: 1px solid rgba(180, 95, 6, 0.08);
            font-size: 13px;
            color: #475a52;
            margin: 20px 0;
            line-height: 1.6;
          }

          .donation-note strong {
            color: #0f1f17;
          }

          /* ── Submit Button ────────────────────────────────────────────── */
          .btn-submit {
            width: 100%;
            padding: 16px 24px;
            background: linear-gradient(135deg, #b45f06 0%, #8e4a05 100%);
            color: #ffffff;
            border: none;
            border-radius: 12px;
            font-size: 16px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.2s;
            min-height: 54px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            box-shadow: 0 4px 16px rgba(180, 95, 6, 0.2);
          }

          .btn-submit:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(180, 95, 6, 0.3);
          }

          .btn-submit:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            transform: none;
          }

          .btn-submit .spinner {
            display: inline-block;
            width: 20px;
            height: 20px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            border-top-color: #ffffff;
            animation: spin 0.6s linear infinite;
          }

          @keyframes spin {
            to { transform: rotate(360deg); }
          }

          /* ── Error Message ────────────────────────────────────────────── */
          .error-message {
            padding: 14px 18px;
            background: rgba(179, 38, 30, 0.06);
            border: 1px solid #f5c6cb;
            color: #b3261e;
            border-radius: 12px;
            font-size: 14px;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
          }

          .error-message .icon {
            font-size: 18px;
          }

          /* ── Payment Methods Section ──────────────────────────────────── */
          .payment-methods {
            display: flex;
            gap: 12px;
            justify-content: center;
            margin: 20px 0 8px;
            flex-wrap: wrap;
          }

          .payment-method {
            padding: 6px 14px;
            background: #f6f9f7;
            border-radius: 100px;
            font-size: 12px;
            color: #7a8a82;
            display: flex;
            align-items: center;
            gap: 6px;
          }

          /* ── Responsive ────────────────────────────────────────────────── */
          @media (max-width: 768px) {
            .donation-card {
              padding: 32px 24px;
            }

            .donation-hero h1 {
              font-size: 26px;
            }

            .preset-amounts {
              grid-template-columns: repeat(3, 1fr);
            }

            .form-row {
              grid-template-columns: 1fr;
              gap: 0;
            }
          }

          @media (max-width: 480px) {
            .donation-card {
              padding: 24px 16px;
            }

            .donation-hero h1 {
              font-size: 22px;
            }

            .donation-hero-icon {
              width: 60px;
              height: 60px;
              font-size: 28px;
            }

            .preset-amounts {
              grid-template-columns: repeat(2, 1fr);
            }
          }
        `}</style>

        <div className="donation-container">
          {/* ─── Hero Section ────────────────────────────────────────────── */}
          <div className="donation-hero">
            <div className="donation-hero-icon">❤️</div>
            <h1>Make a <span>Donation</span></h1>
            <p>
              Your generous contribution helps us strengthen the alumni community 
              and create meaningful opportunities for future generations.
            </p>
          </div>

          {/* ─── Donation Card ───────────────────────────────────────────── */}
          <div className="donation-card">
            {apiError && (
              <div className="error-message">
                <span className="icon">⚠️</span>
                {apiError}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* ─── Preset Amounts ────────────────────────────────────────── */}
              <div className="preset-amounts">
                {presetAmounts.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    className={`preset-btn ${selectedAmount === amount ? 'active' : ''}`}
                    onClick={() => handlePresetAmount(amount)}
                  >
                    {amount.toLocaleString()}
                    <span className="currency"> BDT</span>
                  </button>
                ))}
              </div>

              <span className="custom-amount-label">Or enter custom amount</span>

              {/* ─── Amount Field ──────────────────────────────────────────── */}
              <div className="form-group">
                <div className="amount-input-wrapper">
                  <span className="currency-symbol">৳</span>
                  <input
                    type="number"
                    id="donation_ammount"
                    name="donation_ammount"
                    value={formData.donation_ammount}
                    onChange={handleChange}
                    className={errors.donation_ammount ? 'error' : ''}
                    placeholder="Enter amount in BDT"
                    min="1"
                    step="1"
                    disabled={loading}
                  />
                </div>
                {errors.donation_ammount && (
                  <span className="field-error">{errors.donation_ammount}</span>
                )}
              </div>

              {/* ─── Name ──────────────────────────────────────────────────── */}
              <div className="form-group">
                <label htmlFor="donation_dname">
                  Full Name <span className="required">*</span>
                </label>
                <div className="input-wrapper">
                  <span className="input-icon">👤</span>
                  <input
                    type="text"
                    id="donation_dname"
                    name="donation_dname"
                    value={formData.donation_dname}
                    onChange={handleChange}
                    className={errors.donation_dname ? 'error' : ''}
                    placeholder="Enter your full name"
                    disabled={loading}
                  />
                </div>
                {errors.donation_dname && (
                  <span className="field-error">{errors.donation_dname}</span>
                )}
              </div>

              {/* ─── Email & Phone Row ────────────────────────────────────── */}
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="donation_demail">
                    Email Address <span className="required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <span className="input-icon">✉️</span>
                    <input
                      type="email"
                      id="donation_demail"
                      name="donation_demail"
                      value={formData.donation_demail}
                      onChange={handleChange}
                      className={errors.donation_demail ? 'error' : ''}
                      placeholder="Enter your email"
                      disabled={loading}
                    />
                  </div>
                  {errors.donation_demail && (
                    <span className="field-error">{errors.donation_demail}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="donation_dphone">
                    Phone Number <span className="required">*</span>
                  </label>
                  <div className="input-wrapper">
                    <span className="input-icon">📱</span>
                    <input
                      type="tel"
                      id="donation_dphone"
                      name="donation_dphone"
                      value={formData.donation_dphone}
                      onChange={handleChange}
                      className={errors.donation_dphone ? 'error' : ''}
                      placeholder="Enter your phone number"
                      disabled={loading}
                    />
                  </div>
                  {errors.donation_dphone && (
                    <span className="field-error">{errors.donation_dphone}</span>
                  )}
                </div>
              </div>

              {/* ─── Donation Note ──────────────────────────────────────────── */}
              <div className="donation-note">
                🔒 <strong>Your information is safe.</strong> Your details will only be 
                used for payment confirmation and will not be stored or shared.
              </div>

              {/* ─── Payment Methods ───────────────────────────────────────── */}
              <div className="payment-methods">
                <span className="payment-method">💳 Card</span>
                <span className="payment-method">🏦 Bank</span>
                <span className="payment-method">📱 Mobile</span>
                <span className="payment-method">🔒 SSL Secure</span>
              </div>

              {/* ─── Submit Button ─────────────────────────────────────────── */}
              <button
                type="submit"
                className="btn-submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Processing...
                  </>
                ) : (
                  <>
                    <span>❤️</span>
                    Continue to Payment
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>

    </>
  );
};

export default Donation;