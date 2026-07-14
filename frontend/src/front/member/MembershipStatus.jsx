// src/front/member/MembershipStatus.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { 
    getMembershipStatus, 
    checkUpgradeEligibility, 
    initiateUpgrade, 
    cancelPendingUpgrade 
} from '../../api/memberApi';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';

const MembershipStatus = () => {
    const { currentUser, refreshMember } = useAuth();
    const navigate = useNavigate();
    
    const [loading, setLoading] = useState(true);
    const [statusData, setStatusData] = useState(null);
    const [upgradeData, setUpgradeData] = useState(null);
    const [pendingPayment, setPendingPayment] = useState(null);
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [upgrading, setUpgrading] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    // ─── Fetch Data ──────────────────────────────────────────────────────────

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            // Get membership status
            const statusResponse = await getMembershipStatus();
            if (statusResponse.success) {
                setStatusData(statusResponse.data);
            }

            // Check upgrade eligibility
            const upgradeResponse = await checkUpgradeEligibility();
            
            if (upgradeResponse.success) {
                setUpgradeData(upgradeResponse.data);
                setPendingPayment(null);
            } else {
                // Handle pending payment
                if (upgradeResponse.data?.reason === 'pending_payment') {
                    const paymentData = upgradeResponse.data;
                    setPendingPayment(paymentData);
                    setTimeRemaining(paymentData.time_remaining || 0);
                    
                    // Show notification for pending payment
                    if (paymentData.time_remaining > 0) {
                        showPendingPaymentNotification(paymentData);
                    }
                }
            }
        } catch (error) {
            console.error('Error fetching membership data:', error);
            toast.error('Failed to load membership data');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // ─── Timer for Pending Payment ──────────────────────────────────────────

    useEffect(() => {
        let interval;
        
        if (pendingPayment && timeRemaining > 0) {
            // Update timer every 60 seconds
            interval = setInterval(() => {
                setTimeRemaining(prev => Math.max(0, prev - 1));
            }, 60000);
        }

        return () => clearInterval(interval);
    }, [pendingPayment, timeRemaining]);

    // ─── Show Pending Payment Notification ──────────────────────────────────

    const showPendingPaymentNotification = (data) => {
        const timeStr = formatTimeRemaining(data.time_remaining);
        
        Swal.fire({
            title: '⏳ Pending Payment',
            html: `
                <div style="text-align: left;">
                    <p>You have a pending upgrade payment that was initiated but not completed.</p>
                    <div style="background: #f6f9f7; padding: 12px; border-radius: 8px; margin: 12px 0;">
                        <p style="margin: 4px 0;">
                            <strong>Payment ID:</strong> #${data.payment_id}
                        </p>
                        <p style="margin: 4px 0;">
                            <strong>Time Remaining:</strong> 
                            <span style="color: ${data.time_remaining < 5 ? '#b3261e' : '#b45f06'}; font-weight: 600;">
                                ${timeStr}
                            </span>
                        </p>
                        <p style="margin: 4px 0; font-size: 13px; color: #7a8a82;">
                            ⏰ Auto-cancels after 30 minutes
                        </p>
                    </div>
                    <p style="font-size: 13px; color: #7a8a82;">
                        You can cancel the pending payment and try again, or wait for it to expire automatically.
                    </p>
                </div>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Cancel Payment',
            cancelButtonText: 'Check Later',
            confirmButtonColor: '#b3261e',
            cancelButtonColor: '#6c757d',
        }).then((result) => {
            if (result.isConfirmed) {
                handleCancelPending();
            }
        });
    };

    // ─── Format Time Remaining ─────────────────────────────────────────────

    const formatTimeRemaining = (minutes) => {
        if (minutes < 1) return 'Less than 1 minute';
        if (minutes < 60) return `${Math.round(minutes)} minutes`;
        const hours = Math.floor(minutes / 60);
        const mins = Math.round(minutes % 60);
        return `${hours}h ${mins}m`;
    };

    const getTimerColor = () => {
        if (timeRemaining < 5) return '#b3261e';
        if (timeRemaining < 10) return '#f59e0b';
        return '#b45f06';
    };

    // ─── Handlers ────────────────────────────────────────────────────────────

    const handleCancelPending = async () => {
        if (cancelling) return;

        const result = await Swal.fire({
            title: 'Cancel Pending Payment?',
            html: `
                <p>Are you sure you want to cancel your pending upgrade payment?</p>
                <p style="font-size: 13px; color: #7a8a82;">
                    You can try upgrading again anytime after cancellation.
                </p>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Yes, Cancel',
            cancelButtonText: 'No, Keep It',
            confirmButtonColor: '#b3261e',
            cancelButtonColor: '#6c757d',
        });

        if (result.isConfirmed) {
            setCancelling(true);
            try {
                await cancelPendingUpgrade();
                toast.success('Pending payment cancelled successfully');
                setPendingPayment(null);
                setTimeRemaining(0);
                // Refresh data
                await fetchData();
                // Refresh member data
                await refreshMember();
            } catch (error) {
                console.error('Error cancelling pending payment:', error);
                toast.error(error.response?.data?.message || 'Failed to cancel pending payment');
            } finally {
                setCancelling(false);
            }
        }
    };

    const handleUpgrade = async () => {
        if (!upgradeData?.eligible || upgrading) return;

        const result = await Swal.fire({
            title: 'Upgrade to Lifetime Member?',
            html: `
                <div style="text-align: left;">
                    <p>You are about to upgrade to <strong>Lifetime Membership</strong>.</p>
                    <div style="background: #fdf6e3; padding: 16px; border-radius: 8px; margin: 12px 0; border: 1px solid rgba(255, 215, 0, 0.3);">
                        <p style="margin: 4px 0; font-size: 14px; color: #475a52;">
                            Current Membership: <strong>${upgradeData.current_type}</strong>
                        </p>
                        <p style="margin: 4px 0; font-size: 20px; font-weight: 800; color: #b45f06;">
                            Fee: BDT ${upgradeData.fee.toLocaleString()}
                        </p>
                        ${upgradeData.expiry_date ? `
                            <p style="margin: 4px 0; font-size: 13px; color: #7a8a82;">
                                Current Expiry: ${upgradeData.expiry_date}
                            </p>
                        ` : ''}
                    </div>
                    <p style="font-size: 13px; color: #7a8a82;">
                        ⭐ Lifetime membership gives you permanent access to all KUBAA benefits.
                    </p>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#b45f06',
            cancelButtonColor: '#6c757d',
            confirmButtonText: 'Yes, Upgrade Now',
            cancelButtonText: 'Cancel',
            reverseButtons: true,
        });

        if (result.isConfirmed) {
            setUpgrading(true);
            try {
                const response = await initiateUpgrade();
                if (response.success && response.data?.redirect_url) {
                    // Redirect to SSL payment page
                    window.location.href = response.data.redirect_url;
                } else {
                    toast.error('Failed to initiate upgrade. Please try again.');
                }
            } catch (error) {
                console.error('Upgrade error:', error);
                const message = error.response?.data?.message || 'Failed to initiate upgrade';
                toast.error(message);
                
                // If there's a pending payment, refresh data
                if (error.response?.data?.data?.reason === 'pending_payment') {
                    await fetchData();
                }
            } finally {
                setUpgrading(false);
            }
        }
    };

    const formatDate = (date) => {
        if (!date) return 'N/A';
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    // ─── Loading State ──────────────────────────────────────────────────────

    if (loading) {
        return (
            <>
                <Header />
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Loading membership details...</p>
                </div>
                <Footer />
            </>
        );
    }

    // ─── Render ──────────────────────────────────────────────────────────────

    return (
        <>
            <Header />
            
            <main className="membership-status-page">
                <style>{`
                    .membership-status-page {
                        min-height: 100vh;
                        padding-top: 100px;
                        background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
                        font-family: 'Ubuntu Sans', sans-serif;
                    }

                    .status-container {
                        max-width: 800px;
                        margin: 0 auto;
                        padding: 0 20px 60px;
                    }

                    .status-card {
                        background: #ffffff;
                        border-radius: 20px;
                        padding: 40px;
                        border: 1px solid rgba(15, 42, 30, 0.06);
                        box-shadow: 0 4px 20px rgba(15, 42, 30, 0.06);
                        margin-bottom: 24px;
                    }

                    .status-header {
                        display: flex;
                        align-items: center;
                        gap: 16px;
                        margin-bottom: 24px;
                    }

                    .status-icon {
                        font-size: 48px;
                    }

                    .status-title {
                        font-size: 24px;
                        font-weight: 800;
                        color: #0f1f17;
                        margin: 0;
                    }

                    .status-subtitle {
                        font-size: 14px;
                        color: #475a52;
                        margin: 0;
                    }

                    .badge {
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                        padding: 6px 16px;
                        border-radius: 100px;
                        font-size: 13px;
                        font-weight: 600;
                    }

                    .badge-success { background: rgba(31, 138, 76, 0.1); color: #1f8a4c; }
                    .badge-warning { background: rgba(180, 95, 6, 0.1); color: #b45f06; }
                    .badge-danger { background: rgba(179, 38, 30, 0.1); color: #b3261e; }
                    .badge-info { background: rgba(29, 111, 165, 0.1); color: #1d6fa5; }
                    .badge-gold { background: rgba(255, 215, 0, 0.15); color: #b8860b; }

                    .info-grid {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 16px;
                        margin-top: 16px;
                    }

                    .info-item {
                        display: flex;
                        flex-direction: column;
                        padding: 12px;
                        background: #f6f9f7;
                        border-radius: 10px;
                    }

                    .info-label {
                        font-size: 12px;
                        color: #7a8a82;
                        font-weight: 600;
                        text-transform: uppercase;
                        letter-spacing: 0.5px;
                    }

                    .info-value {
                        font-size: 16px;
                        font-weight: 600;
                        color: #0f1f17;
                        margin-top: 2px;
                    }

                    /* ─── Upgrade Section ────────────────────────────────────── */
                    .upgrade-section {
                        background: linear-gradient(135deg, #fdf6e3 0%, #fef9f0 100%);
                        border: 2px solid rgba(255, 215, 0, 0.3);
                        border-radius: 16px;
                        padding: 24px;
                        margin-top: 16px;
                    }

                    .upgrade-title {
                        font-size: 18px;
                        font-weight: 700;
                        color: #0f1f17;
                        margin-bottom: 4px;
                    }

                    .upgrade-subtitle {
                        font-size: 14px;
                        color: #475a52;
                        margin-bottom: 16px;
                    }

                    .upgrade-benefits {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 8px;
                        margin: 12px 0 20px;
                    }

                    .benefit-item {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        font-size: 13px;
                        color: #475a52;
                    }

                    .benefit-item svg {
                        color: #b45f06;
                        flex-shrink: 0;
                    }

                    .upgrade-actions {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        flex-wrap: wrap;
                        gap: 12px;
                    }

                    .upgrade-fee {
                        display: flex;
                        flex-direction: column;
                    }

                    .upgrade-fee .label {
                        font-size: 12px;
                        color: #7a8a82;
                    }

                    .upgrade-fee .amount {
                        font-size: 22px;
                        font-weight: 800;
                        color: #b45f06;
                    }

                    .btn-upgrade {
                        padding: 12px 32px;
                        background: #b45f06;
                        color: #ffffff;
                        border: none;
                        border-radius: 10px;
                        font-size: 15px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.2s;
                        font-family: 'Ubuntu Sans', sans-serif;
                        min-width: 200px;
                    }

                    .btn-upgrade:hover:not(:disabled) {
                        background: #8e4a05;
                        transform: translateY(-1px);
                        box-shadow: 0 4px 16px rgba(180, 95, 6, 0.25);
                    }

                    .btn-upgrade:disabled {
                        opacity: 0.6;
                        cursor: not-allowed;
                    }

                    .btn-upgrade .spinner-small {
                        display: inline-block;
                        width: 18px;
                        height: 18px;
                        border: 2px solid rgba(255, 255, 255, 0.3);
                        border-radius: 50%;
                        border-top-color: #ffffff;
                        animation: spin 0.6s linear infinite;
                        margin-right: 8px;
                    }

                    /* ─── Pending Payment Section ────────────────────────────── */
                    .pending-payment-section {
                        margin-top: 16px;
                    }

                    .pending-payment-card {
                        background: #fff;
                        border: 2px solid #f59e0b;
                        border-radius: 16px;
                        padding: 24px;
                        box-shadow: 0 4px 20px rgba(245, 158, 11, 0.1);
                    }

                    .pending-payment-card .title {
                        font-size: 18px;
                        font-weight: 700;
                        color: #0f1f17;
                        margin-bottom: 4px;
                    }

                    .pending-payment-card .subtitle {
                        font-size: 14px;
                        color: #475a52;
                        margin-bottom: 16px;
                    }

                    .payment-info {
                        display: grid;
                        grid-template-columns: 1fr 1fr 1fr;
                        gap: 12px;
                        background: #f6f9f7;
                        border-radius: 10px;
                        padding: 16px;
                        margin-bottom: 16px;
                    }

                    .payment-info-item {
                        display: flex;
                        flex-direction: column;
                    }

                    .payment-info-item .label {
                        font-size: 11px;
                        color: #7a8a82;
                        font-weight: 600;
                        text-transform: uppercase;
                        letter-spacing: 0.5px;
                    }

                    .payment-info-item .value {
                        font-size: 15px;
                        font-weight: 600;
                        color: #0f1f17;
                        margin-top: 2px;
                    }

                    .payment-info-item .value.timer {
                        color: #b45f06;
                    }

                    .payment-info-item .value.timer.warning {
                        color: #b3261e;
                    }

                    .payment-actions {
                        display: flex;
                        gap: 12px;
                        flex-wrap: wrap;
                    }

                    .btn-cancel-payment {
                        padding: 10px 24px;
                        background: #b3261e;
                        color: #fff;
                        border: none;
                        border-radius: 8px;
                        font-size: 14px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.2s;
                        font-family: 'Ubuntu Sans', sans-serif;
                    }

                    .btn-cancel-payment:hover:not(:disabled) {
                        background: #8a1d17;
                    }

                    .btn-cancel-payment:disabled {
                        opacity: 0.6;
                        cursor: not-allowed;
                    }

                    .btn-retry-payment {
                        padding: 10px 24px;
                        background: #f0f3f2;
                        color: #475a52;
                        border: none;
                        border-radius: 8px;
                        font-size: 14px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.2s;
                        font-family: 'Ubuntu Sans', sans-serif;
                    }

                    .btn-retry-payment:hover {
                        background: #e0e5e3;
                    }

                    .payment-note {
                        font-size: 13px;
                        color: #7a8a82;
                        margin-top: 12px;
                        padding: 12px;
                        background: rgba(245, 158, 11, 0.05);
                        border-radius: 8px;
                        border: 1px solid rgba(245, 158, 11, 0.15);
                    }

                    /* ─── Lifetime Member Card ────────────────────────────────── */
                    .lifetime-member-card {
                        background: linear-gradient(135deg, #fdf6e3 0%, #fef9f0 100%);
                        border: 2px solid #ffd700;
                        border-radius: 16px;
                        padding: 32px;
                        text-align: center;
                    }

                    .lifetime-member-card .icon {
                        font-size: 56px;
                        margin-bottom: 12px;
                    }

                    .lifetime-member-card h2 {
                        font-size: 24px;
                        font-weight: 800;
                        color: #0f1f17;
                        margin-bottom: 8px;
                    }

                    .lifetime-member-card p {
                        font-size: 14px;
                        color: #475a52;
                    }

                    /* ─── Loading ────────────────────────────────────────────────── */
                    .loading-container {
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

                    @keyframes spin {
                        to { transform: rotate(360deg); }
                    }

                    /* ─── Responsive ────────────────────────────────────────────── */
                    @media (max-width: 768px) {
                        .status-container {
                            padding: 0 16px 40px;
                        }

                        .status-card {
                            padding: 24px 20px;
                        }

                        .info-grid {
                            grid-template-columns: 1fr;
                        }

                        .upgrade-benefits {
                            grid-template-columns: 1fr;
                        }

                        .upgrade-actions {
                            flex-direction: column;
                            align-items: stretch;
                        }

                        .btn-upgrade {
                            width: 100%;
                        }

                        .payment-info {
                            grid-template-columns: 1fr;
                        }

                        .payment-actions {
                            flex-direction: column;
                        }

                        .payment-actions button {
                            width: 100%;
                        }

                        .status-header {
                            flex-direction: column;
                            text-align: center;
                        }
                    }
                `}</style>

                <div className="status-container">
                    {/* ─── Current Status ────────────────────────────────────────── */}

                    <div className="status-card">
                        <div className="status-header">
                            <div className="status-icon">🏅</div>
                            <div>
                                <h1 className="status-title">Membership Status</h1>
                                <p className="status-subtitle">Your current membership details</p>
                            </div>
                        </div>

                        {statusData && (
                            <>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
                                    <span className={`badge ${
                                        statusData.status_code === 1 ? 'badge-success' :
                                        statusData.status_code === 0 ? 'badge-danger' : 'badge-warning'
                                    }`}>
                                        {statusData.status_label}
                                    </span>
                                    <span className={`badge ${
                                        statusData.type_code === 100 ? 'badge-gold' : 'badge-info'
                                    }`}>
                                        {statusData.type_label}
                                    </span>
                                </div>

                                <div className="info-grid">
                                    <div className="info-item">
                                        <span className="info-label">Membership Status</span>
                                        <span className="info-value">{statusData.status_label}</span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Membership Type</span>
                                        <span className="info-value">{statusData.type_label}</span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Expiry Date</span>
                                        <span className="info-value">
                                            {statusData.expiry_date ? formatDate(statusData.expiry_date) : 'Lifetime'}
                                        </span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Days Left</span>
                                        <span className="info-value">
                                            {statusData.days_left === 'Lifetime' ? '∞' : statusData.days_left || 0}
                                        </span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Registration Paid</span>
                                        <span className="info-value">{statusData.registration_paid ? '✅ Yes' : '❌ No'}</span>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Payment Complete</span>
                                        <span className="info-value">{statusData.payment_complete ? '✅ Yes' : '❌ No'}</span>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* ─── Pending Payment Section ───────────────────────────────── */}

                    {pendingPayment && (
                        <div className="pending-payment-section">
                            <div className="pending-payment-card">
                                <div className="title">⏳ Pending Upgrade Payment</div>
                                <div className="subtitle">
                                    You have an ongoing upgrade payment that hasn't been completed.
                                </div>

                                <div className="payment-info">
                                    <div className="payment-info-item">
                                        <span className="label">Payment ID</span>
                                        <span className="value">#{pendingPayment.payment_id}</span>
                                    </div>
                                    <div className="payment-info-item">
                                        <span className="label">Time Remaining</span>
                                        <span className={`value timer ${timeRemaining < 5 ? 'warning' : ''}`}>
                                            {formatTimeRemaining(timeRemaining)}
                                        </span>
                                    </div>
                                    <div className="payment-info-item">
                                        <span className="label">Status</span>
                                        <span className="value">
                                            <span className="badge badge-warning">Pending</span>
                                        </span>
                                    </div>
                                </div>

                                <div className="payment-actions">
                                    <button
                                        className="btn-cancel-payment"
                                        onClick={handleCancelPending}
                                        disabled={cancelling}
                                    >
                                        {cancelling ? 'Cancelling...' : 'Cancel Payment'}
                                    </button>
                                    <button
                                        className="btn-retry-payment"
                                        onClick={() => window.location.reload()}
                                    >
                                        Check Status
                                    </button>
                                </div>

                                <div className="payment-note">
                                    💡 The payment will be automatically cancelled after 30 minutes.
                                    You can try again after cancellation.
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ─── Upgrade Section ───────────────────────────────────────── */}

                    {upgradeData?.eligible && !pendingPayment && (
                        <div className="upgrade-section">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                                <span style={{ fontSize: '28px' }}>⭐</span>
                                <div>
                                    <div className="upgrade-title">Upgrade to Lifetime Member</div>
                                    <div className="upgrade-subtitle">
                                        Get permanent access to all KUBAA benefits
                                    </div>
                                </div>
                            </div>

                            <div className="upgrade-benefits">
                                <div className="benefit-item">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    Never renew your membership again
                                </div>
                                <div className="benefit-item">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    Lifetime access to alumni network
                                </div>
                                <div className="benefit-item">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    Priority event invitations
                                </div>
                                <div className="benefit-item">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    Exclusive lifetime member benefits
                                </div>
                            </div>

                            <div className="upgrade-actions">
                                <div className="upgrade-fee">
                                    <span className="label">Upgrade Fee</span>
                                    <span className="amount">BDT {upgradeData.fee.toLocaleString()}</span>
                                </div>
                                <button
                                    className="btn-upgrade"
                                    onClick={handleUpgrade}
                                    disabled={upgrading}
                                >
                                    {upgrading ? (
                                        <>
                                            <span className="spinner-small"></span>
                                            Processing...
                                        </>
                                    ) : (
                                        'Upgrade to Lifetime'
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ─── Already Lifetime Member ───────────────────────────────── */}

                    {statusData?.type_code === 100 && (
                        <div className="lifetime-member-card">
                            <div className="icon">🌟</div>
                            <h2>You're a Lifetime Member!</h2>
                            <p>Congratulations! You have lifetime access to all KUBAA benefits.</p>
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </>
    );
};

export default MembershipStatus;