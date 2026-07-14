// src/front/member/ChangePassword.jsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { changePassword } from '../../api/memberApi';

const ChangePassword = () => {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  });
  
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // ─── Password Strength Check ──────────────────────────────────────────

  const getPasswordStrength = (password) => {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.match(/[a-z]/)) score++;
    if (password.match(/[A-Z]/)) score++;
    if (password.match(/[0-9]/)) score++;
    if (password.match(/[^a-zA-Z0-9]/)) score++;
    return score;
  };

  const getStrengthLabel = (score) => {
    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    return labels[Math.min(score, 4)];
  };

  const getStrengthColor = (score) => {
    const colors = ['#dc3545', '#fd7e14', '#ffc107', '#28a745', '#1f8a4c'];
    return colors[Math.min(score, 4)];
  };

  const getStrengthWidth = (score) => {
    return `${(score / 5) * 100}%`;
  };

  // ─── Handlers ──────────────────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.current_password) {
      newErrors.current_password = 'Current password is required';
    }

    if (!formData.new_password) {
      newErrors.new_password = 'New password is required';
    } else if (formData.new_password.length < 8) {
      newErrors.new_password = 'Password must be at least 8 characters';
    } else if (formData.new_password === formData.current_password) {
      newErrors.new_password = 'New password must be different from current password';
    }

    if (!formData.new_password_confirmation) {
      newErrors.new_password_confirmation = 'Please confirm your new password';
    } else if (formData.new_password !== formData.new_password_confirmation) {
      newErrors.new_password_confirmation = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Mark all fields as touched
    setTouched({
      current_password: true,
      new_password: true,
      new_password_confirmation: true,
    });

    if (!validate()) return;

    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const result = await changePassword({
        current_password: formData.current_password,
        new_password: formData.new_password,
        new_password_confirmation: formData.new_password_confirmation,
      });

      if (result.success) {
        setSuccessMessage('Password changed successfully!');
        setFormData({
          current_password: '',
          new_password: '',
          new_password_confirmation: '',
        });
        setTouched({});
        
        // Redirect after 2 seconds
        setTimeout(() => {
          navigate('/member/dashboard');
        }, 2000);
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to change password. Please try again.';
      setErrorMessage(message);
      
      // If current password is wrong, highlight that field
      if (message.toLowerCase().includes('current password')) {
        setErrors(prev => ({ ...prev, current_password: message }));
      }
    } finally {
      setLoading(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <>
      <Header />
      
      <main className="change-password-page">
        <style>{`
          .change-password-page {
            min-height: 100vh;
            padding-top: 100px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
          }

          .password-container {
            max-width: 560px;
            margin: 0 auto;
            padding: 0 20px 60px;
          }

          .password-card {
            background: #ffffff;
            border-radius: 20px;
            padding: 40px 36px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            box-shadow: 0 4px 20px rgba(15, 42, 30, 0.06);
          }

          .password-header {
            margin-bottom: 32px;
            text-align: center;
          }

          .password-header h1 {
            font-size: 28px;
            font-weight: 800;
            color: #0f1f17;
            margin: 0 0 4px;
          }

          .password-header p {
            color: #475a52;
            font-size: 14px;
            margin: 0;
          }

          .password-header .lock-icon {
            font-size: 48px;
            margin-bottom: 12px;
          }

          /* ─── Form ──────────────────────────────────────────────────────── */
          .password-form {
            display: flex;
            flex-direction: column;
            gap: 20px;
          }

          .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;
          }

          .form-group label {
            font-size: 14px;
            font-weight: 600;
            color: #0f1f17;
          }

          .form-group label .required {
            color: #dc3545;
          }

          .password-input-wrapper {
            position: relative;
          }

          .password-input-wrapper input {
            width: 100%;
            padding: 10px 14px 10px 14px;
            border: 1.5px solid #dce3e0;
            border-radius: 10px;
            font-size: 14px;
            font-family: 'Ubuntu Sans', sans-serif;
            transition: all 0.2s;
            background: #fafbfb;
            color: #0f1f17;
            padding-right: 44px;
          }

          .password-input-wrapper input:focus {
            outline: none;
            border-color: #b45f06;
            background: #ffffff;
            box-shadow: 0 0 0 4px rgba(180, 95, 6, 0.08);
          }

          .password-input-wrapper input.error {
            border-color: #dc3545;
            background: #fff5f5;
          }

          .password-input-wrapper input:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .password-toggle {
            position: absolute;
            right: 12px;
            top: 50%;
            transform: translateY(-50%);
            background: none;
            border: none;
            cursor: pointer;
            padding: 4px;
            color: #7a8a82;
            transition: color 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
          }

          .password-toggle:hover {
            color: #0f1f17;
          }

          .field-error {
            font-size: 12px;
            color: #dc3545;
          }

          .field-hint {
            font-size: 12px;
            color: #7a8a82;
          }

          /* ─── Password Strength ───────────────────────────────────────── */
          .strength-container {
            margin-top: 4px;
          }

          .strength-bar {
            height: 4px;
            background: #e8edf0;
            border-radius: 4px;
            overflow: hidden;
            margin-bottom: 4px;
          }

          .strength-bar-fill {
            height: 100%;
            border-radius: 4px;
            transition: all 0.3s ease;
          }

          .strength-label {
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            color: #7a8a82;
          }

          .strength-label span {
            font-weight: 600;
          }

          /* ─── Messages ──────────────────────────────────────────────────── */
          .success-message {
            padding: 12px 16px;
            background: rgba(31, 138, 76, 0.1);
            border: 1px solid #1f8a4c;
            color: #1f8a4c;
            border-radius: 8px;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
          }

          .error-message {
            padding: 12px 16px;
            background: rgba(179, 38, 30, 0.1);
            border: 1px solid #b3261e;
            color: #b3261e;
            border-radius: 8px;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
          }

          /* ─── Buttons ───────────────────────────────────────────────────── */
          .form-actions {
            display: flex;
            gap: 12px;
            margin-top: 8px;
          }

          .btn-cancel {
            flex: 1;
            padding: 12px 24px;
            background: transparent;
            color: #475a52;
            border: 1.5px solid #dce3e0;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .btn-cancel:hover {
            background: #f0f3f2;
          }

          .btn-save {
            flex: 2;
            padding: 12px 32px;
            background: #b45f06;
            color: #ffffff;
            border: none;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .btn-save:hover:not(:disabled) {
            background: #8e4a05;
            transform: translateY(-1px);
          }

          .btn-save:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .spinner {
            display: inline-block;
            width: 18px;
            height: 18px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            border-top-color: #ffffff;
            animation: spin 0.6s linear infinite;
            margin-right: 8px;
          }

          @keyframes spin {
            to { transform: rotate(360deg); }
          }

          /* ─── Responsive ──────────────────────────────────────────────── */
          @media (max-width: 768px) {
            .password-card {
              padding: 28px 20px;
            }

            .form-actions {
              flex-direction: column;
            }

            .btn-cancel,
            .btn-save {
              width: 100%;
            }
          }

          @media (max-width: 480px) {
            .password-card {
              padding: 20px 16px;
            }

            .password-header h1 {
              font-size: 22px;
            }
          }
        `}</style>

        <div className="password-container">
          <div className="password-card">
            <div className="password-header">
              <div className="lock-icon">🔒</div>
              <h1>Change Password</h1>
              <p>Update your account password to keep it secure</p>
            </div>

            {/* Success Message */}
            {successMessage && (
              <div className="success-message">
                <span>✅</span> {successMessage}
              </div>
            )}

            {/* Error Message */}
            {errorMessage && (
              <div className="error-message">
                <span>⚠️</span> {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="password-form" noValidate>
              {/* Current Password */}
              <div className="form-group">
                <label htmlFor="current_password">
                  Current Password <span className="required">*</span>
                </label>
                <div className="password-input-wrapper">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    id="current_password"
                    name="current_password"
                    value={formData.current_password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Enter your current password"
                    className={errors.current_password && touched.current_password ? 'error' : ''}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
                    disabled={loading}
                  >
                    {showCurrentPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5"/>
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5"/>
                        <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5"/>
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5"/>
                      </svg>
                    )}
                  </button>
                </div>
                {errors.current_password && touched.current_password && (
                  <span className="field-error">{errors.current_password}</span>
                )}
              </div>

              {/* New Password */}
              <div className="form-group">
                <label htmlFor="new_password">
                  New Password <span className="required">*</span>
                </label>
                <div className="password-input-wrapper">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    id="new_password"
                    name="new_password"
                    value={formData.new_password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Enter your new password (min 8 characters)"
                    className={errors.new_password && touched.new_password ? 'error' : ''}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    disabled={loading}
                  >
                    {showNewPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5"/>
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5"/>
                        <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5"/>
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5"/>
                      </svg>
                    )}
                  </button>
                </div>
                {errors.new_password && touched.new_password && (
                  <span className="field-error">{errors.new_password}</span>
                )}
                
                {/* Password Strength */}
                {formData.new_password && (
                  <div className="strength-container">
                    <div className="strength-bar">
                      <div 
                        className="strength-bar-fill"
                        style={{
                          width: getStrengthWidth(getPasswordStrength(formData.new_password)),
                          background: getStrengthColor(getPasswordStrength(formData.new_password))
                        }}
                      />
                    </div>
                    <div className="strength-label">
                      <span>Password strength:</span>
                      <span style={{ color: getStrengthColor(getPasswordStrength(formData.new_password)) }}>
                        {getStrengthLabel(getPasswordStrength(formData.new_password))}
                      </span>
                    </div>
                  </div>
                )}
                <span className="field-hint">
                  Must be at least 8 characters with uppercase, lowercase, number, and special character
                </span>
              </div>

              {/* Confirm Password */}
              <div className="form-group">
                <label htmlFor="new_password_confirmation">
                  Confirm New Password <span className="required">*</span>
                </label>
                <div className="password-input-wrapper">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="new_password_confirmation"
                    name="new_password_confirmation"
                    value={formData.new_password_confirmation}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Confirm your new password"
                    className={errors.new_password_confirmation && touched.new_password_confirmation ? 'error' : ''}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    disabled={loading}
                  >
                    {showConfirmPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5"/>
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5"/>
                        <line x1="1" y1="1" x2="23" y2="23" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.5"/>
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5"/>
                      </svg>
                    )}
                  </button>
                </div>
                {errors.new_password_confirmation && touched.new_password_confirmation && (
                  <span className="field-error">{errors.new_password_confirmation}</span>
                )}
              </div>

              {/* Actions */}
              <div className="form-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => navigate('/member/dashboard')}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-save"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner"></span>
                      Updating...
                    </>
                  ) : (
                    'Update Password'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default ChangePassword;