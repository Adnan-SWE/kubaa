// src/front/member/MemberPayments.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { getPaymentHistory } from '../../api/memberApi';

// ─── Status Mapping ──────────────────────────────────────────────────
const STATUS_MAP = {
  'all': null,
  'pending': 0,
  'processing': 1,
  'completed': 2,
  'failed': 3,
  'cancelled': 4,
};

const STATUS_LABELS = {
  0: 'Pending',
  1: 'Processing',
  2: 'Completed',
  3: 'Failed',
  4: 'Cancelled',
};

const getStatusBadge = (statusCode) => {
  const badges = {
    2: 'success',   // Completed
    0: 'warning',   // Pending
    1: 'info',      // Processing
    3: 'danger',    // Failed
    4: 'secondary', // Cancelled
  };
  return badges[statusCode] || 'secondary';
};

const getStatusIcon = (statusCode) => {
  const icons = {
    2: '✅',        // Completed
    0: '⏳',        // Pending
    1: '🔄',        // Processing
    3: '❌',        // Failed
    4: '🚫',        // Cancelled
  };
  return icons[statusCode] || '📌';
};

const MemberPayments = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'completed', 'failed'
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [perPage] = useState(10);

  // ─── Fetch Payments ──────────────────────────────────────────────────

  useEffect(() => {
    fetchPayments();
  }, [currentPage, filter]);

  const fetchPayments = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const statusCode = STATUS_MAP[filter];
      const params = {
        page: currentPage,
        per_page: perPage,
      };
      
      // Only add status param if not 'all'
      if (statusCode !== null) {
        params.status = statusCode;
      }
      
      const result = await getPaymentHistory(params);
      
      if (result.success) {
        setPayments(result.data.data || []);
        setTotalPages(result.data.last_page || 1);
      } else {
        setErrorMessage('Failed to load payment history');
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
      setErrorMessage('Failed to load payment history. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ─── Filter Handlers ─────────────────────────────────────────────────

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setCurrentPage(1);
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  // ─── Payment Detail Modal ────────────────────────────────────────────

  const openPaymentDetail = (payment) => {
    setSelectedPayment(payment);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedPayment(null);
  };

  // ─── Format Currency ─────────────────────────────────────────────────

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'BDT',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // ─── Get Filter Counts ──────────────────────────────────────────────

  const getFilterCounts = () => {
    const all = payments.length;
    const completed = payments.filter(p => p.status_code === 2).length;
    const pending = payments.filter(p => p.status_code === 0).length;
    const failed = payments.filter(p => p.status_code === 3).length;
    return { all, completed, pending, failed };
  };

  const counts = getFilterCounts();

  // ─── Render Payment Row ──────────────────────────────────────────────

  const renderPaymentRow = (payment) => (
    <tr 
      key={payment.id} 
      className="payment-row"
      onClick={() => openPaymentDetail(payment)}
    >
      <td>
        <div className="payment-code">{payment.code}</div>
      </td>
      <td>{payment.date}</td>
      <td>{payment.membership_type}</td>
      <td>{payment.type}</td>
      <td className="payment-amount">{formatCurrency(payment.amount)}</td>
      <td>
        <span className={`status-badge status-${getStatusBadge(payment.status_code)}`}>
          {getStatusIcon(payment.status_code)} {payment.status}
        </span>
      </td>
      <td>{payment.method}</td>
      <td>
        <button 
          className="btn-view-detail"
          onClick={(e) => {
            e.stopPropagation();
            openPaymentDetail(payment);
          }}
        >
          View
        </button>
      </td>
    </tr>
  );

  // ─── Render ──────────────────────────────────────────────────────────

  const filteredPayments = payments.filter(payment => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      payment.code?.toLowerCase().includes(search) ||
      payment.membership_type?.toLowerCase().includes(search) ||
      payment.status?.toLowerCase().includes(search)
    );
  });

  return (
    <>
      <Header />
      
      <main className="member-payments-page">
        <style>{`
          .member-payments-page {
            min-height: 100vh;
            padding-top: 100px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
          }

          .payments-container {
            max-width: 1100px;
            margin: 0 auto;
            padding: 0 20px 60px;
          }

          .payments-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 32px;
            flex-wrap: wrap;
            gap: 16px;
          }

          .payments-title h1 {
            font-size: 28px;
            font-weight: 800;
            color: #0f1f17;
            margin: 0 0 4px;
          }

          .payments-title p {
            color: #475a52;
            font-size: 14px;
            margin: 0;
          }

          .payments-stats {
            display: flex;
            gap: 12px;
            flex-wrap: wrap;
          }

          .stat-chip {
            padding: 8px 16px;
            background: #ffffff;
            border-radius: 100px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            font-size: 13px;
            font-weight: 600;
            color: #0f1f17;
          }

          .stat-chip span {
            color: #7a8a82;
            font-weight: 400;
          }

          .stat-chip.active {
            border-color: #b45f06;
            background: rgba(180, 95, 6, 0.05);
            color: #b45f06;
          }

          /* ─── Filters ───────────────────────────────────────────────────── */
          .payments-filters {
            display: flex;
            gap: 12px;
            flex-wrap: wrap;
            margin-bottom: 20px;
            align-items: center;
          }

          .filter-group {
            display: flex;
            gap: 6px;
            background: #ffffff;
            border-radius: 10px;
            padding: 4px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            flex-wrap: wrap;
          }

          .filter-btn {
            padding: 6px 16px;
            border: none;
            border-radius: 8px;
            font-family: 'Ubuntu Sans', sans-serif;
            font-size: 13px;
            font-weight: 500;
            color: #475a52;
            background: transparent;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 4px;
          }

          .filter-btn:hover {
            background: rgba(180, 95, 6, 0.05);
            color: #b45f06;
          }

          .filter-btn.active {
            background: #b45f06;
            color: #ffffff;
          }

          .filter-count {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-width: 20px;
            height: 20px;
            padding: 0 6px;
            border-radius: 100px;
            background: rgba(255, 255, 255, 0.2);
            font-size: 11px;
            font-weight: 700;
          }

          .filter-btn.active .filter-count {
            background: rgba(255, 255, 255, 0.25);
          }

          .search-input {
            padding: 8px 16px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            border-radius: 10px;
            font-family: 'Ubuntu Sans', sans-serif;
            font-size: 14px;
            background: #ffffff;
            min-width: 200px;
            outline: none;
            transition: border-color 0.2s;
            flex: 1;
          }

          .search-input:focus {
            border-color: #b45f06;
          }

          /* ─── Messages ─────────────────────────────────────────────────── */
          .error-message {
            padding: 12px 16px;
            background: rgba(179, 38, 30, 0.1);
            border: 1px solid #b3261e;
            color: #b3261e;
            border-radius: 8px;
            font-size: 14px;
            margin-bottom: 16px;
          }

          /* ─── Table ────────────────────────────────────────────────────── */
          .table-wrapper {
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            border: 1px solid rgba(15, 42, 30, 0.06);
            box-shadow: 0 2px 12px rgba(15, 42, 30, 0.04);
          }

          .table-scroll {
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
          }

          .payments-table {
            width: 100%;
            border-collapse: collapse;
            min-width: 700px;
          }

          .payments-table thead th {
            padding: 14px 16px;
            text-align: left;
            font-size: 12px;
            font-weight: 700;
            color: #7a8a82;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            border-bottom: 1px solid rgba(15, 42, 30, 0.06);
            background: #fafbfb;
          }

          .payments-table tbody td {
            padding: 14px 16px;
            font-size: 14px;
            color: #0f1f17;
            border-bottom: 1px solid rgba(15, 42, 30, 0.04);
            vertical-align: middle;
          }

          .payment-row {
            cursor: pointer;
            transition: background 0.15s;
          }

          .payment-row:hover {
            background: rgba(180, 95, 6, 0.03);
          }

          .payment-code {
            font-weight: 600;
            color: #b45f06;
            font-size: 13px;
          }

          .payment-amount {
            font-weight: 700;
            color: #0f1f17;
          }

          .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 4px 12px;
            border-radius: 100px;
            font-size: 12px;
            font-weight: 600;
          }

          .status-success {
            background: rgba(31, 138, 76, 0.1);
            color: #1f8a4c;
          }

          .status-warning {
            background: rgba(180, 95, 6, 0.1);
            color: #b45f06;
          }

          .status-info {
            background: rgba(29, 111, 165, 0.1);
            color: #1d6fa5;
          }

          .status-danger {
            background: rgba(179, 38, 30, 0.1);
            color: #b3261e;
          }

          .status-secondary {
            background: rgba(108, 117, 125, 0.1);
            color: #6c757d;
          }

          .btn-view-detail {
            padding: 4px 14px;
            background: rgba(180, 95, 6, 0.08);
            color: #b45f06;
            border: 1px solid rgba(180, 95, 6, 0.15);
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .btn-view-detail:hover {
            background: rgba(180, 95, 6, 0.15);
          }

          /* ─── Empty State ─────────────────────────────────────────────── */
          .empty-state {
            text-align: center;
            padding: 60px 20px;
          }

          .empty-icon {
            font-size: 48px;
            margin-bottom: 16px;
          }

          .empty-title {
            font-size: 18px;
            font-weight: 700;
            color: #0f1f17;
            margin-bottom: 8px;
          }

          .empty-subtitle {
            font-size: 14px;
            color: #7a8a82;
          }

          /* ─── Loading ──────────────────────────────────────────────────── */
          .loading-skeleton {
            padding: 20px;
          }

          .skeleton-row {
            display: flex;
            gap: 16px;
            padding: 12px 0;
            border-bottom: 1px solid rgba(15, 42, 30, 0.04);
          }

          .skeleton-cell {
            height: 20px;
            background: #e8edf0;
            border-radius: 4px;
            animation: pulse 1.5s ease-in-out infinite;
          }

          .skeleton-cell:first-child { width: 25%; }
          .skeleton-cell:nth-child(2) { width: 15%; }
          .skeleton-cell:nth-child(3) { width: 20%; }
          .skeleton-cell:nth-child(4) { width: 15%; }
          .skeleton-cell:nth-child(5) { width: 25%; }

          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }

          /* ─── Pagination ───────────────────────────────────────────────── */
          .pagination {
            display: flex;
            justify-content: center;
            gap: 6px;
            padding: 20px;
            border-top: 1px solid rgba(15, 42, 30, 0.06);
          }

          .page-btn {
            padding: 6px 14px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            border-radius: 8px;
            background: #ffffff;
            font-family: 'Ubuntu Sans', sans-serif;
            font-size: 13px;
            font-weight: 500;
            color: #475a52;
            cursor: pointer;
            transition: all 0.2s;
            min-width: 36px;
          }

          .page-btn:hover:not(:disabled) {
            border-color: #b45f06;
            color: #b45f06;
          }

          .page-btn.active {
            background: #b45f06;
            color: #ffffff;
            border-color: #b45f06;
          }

          .page-btn:disabled {
            opacity: 0.4;
            cursor: not-allowed;
          }

          /* ─── Modal ────────────────────────────────────────────────────── */
          .modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            animation: fadeIn 0.2s ease;
          }

          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          .modal-content {
            background: #ffffff;
            border-radius: 16px;
            padding: 32px;
            max-width: 520px;
            width: 90%;
            max-height: 90vh;
            overflow-y: auto;
            animation: slideUp 0.3s ease;
          }

          @keyframes slideUp {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }

          .modal-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
          }

          .modal-header h2 {
            font-size: 20px;
            font-weight: 700;
            color: #0f1f17;
            margin: 0;
          }

          .modal-close {
            background: none;
            border: none;
            font-size: 24px;
            cursor: pointer;
            color: #7a8a82;
            transition: color 0.2s;
          }

          .modal-close:hover {
            color: #0f1f17;
          }

          .modal-body {
            display: flex;
            flex-direction: column;
            gap: 12px;
          }

          .detail-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid rgba(15, 42, 30, 0.06);
          }

          .detail-row:last-child {
            border-bottom: none;
          }

          .detail-label {
            color: #7a8a82;
            font-size: 13px;
          }

          .detail-value {
            font-weight: 600;
            color: #0f1f17;
            font-size: 14px;
            text-align: right;
          }

          .modal-footer {
            margin-top: 20px;
            padding-top: 16px;
            border-top: 1px solid rgba(15, 42, 30, 0.06);
            display: flex;
            justify-content: flex-end;
          }

          .btn-close-modal {
            padding: 8px 24px;
            background: #f0f3f2;
            color: #475a52;
            border: none;
            border-radius: 8px;
            font-family: 'Ubuntu Sans', sans-serif;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.2s;
          }

          .btn-close-modal:hover {
            background: #dce3e0;
          }

          /* ─── Responsive ──────────────────────────────────────────────── */
          @media (max-width: 768px) {
            .payments-header {
              flex-direction: column;
            }

            .payments-filters {
              flex-direction: column;
              align-items: stretch;
            }

            .filter-group {
              flex-wrap: wrap;
            }

            .search-input {
              min-width: 100%;
            }

            .payments-stats {
              flex-wrap: wrap;
            }
          }

          @media (max-width: 480px) {
            .payments-table tbody td {
              font-size: 13px;
              padding: 10px 12px;
            }

            .modal-content {
              padding: 20px;
            }

            .detail-row {
              flex-direction: column;
              gap: 4px;
            }

            .detail-value {
              text-align: left;
            }
          }
        `}</style>

        <div className="payments-container">
          {/* Header */}
          <div className="payments-header">
            <div className="payments-title">
              <h1>My Payments</h1>
              <p>View your complete payment history</p>
            </div>
            <div className="payments-stats">
              <div className={`stat-chip ${filter === 'all' ? 'active' : ''}`}>
                Total: <span>{counts.all}</span>
              </div>
              <div className={`stat-chip ${filter === 'completed' ? 'active' : ''}`}>
                ✅ Completed: <span>{counts.completed}</span>
              </div>
              <div className={`stat-chip ${filter === 'pending' ? 'active' : ''}`}>
                ⏳ Pending: <span>{counts.pending}</span>
              </div>
              <div className={`stat-chip ${filter === 'failed' ? 'active' : ''}`}>
                ❌ Failed: <span>{counts.failed}</span>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="payments-filters">
            <div className="filter-group">
              <button 
                className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
                onClick={() => handleFilterChange('all')}
              >
                All
                <span className="filter-count">{counts.all}</span>
              </button>
              <button 
                className={`filter-btn ${filter === 'completed' ? 'active' : ''}`}
                onClick={() => handleFilterChange('completed')}
              >
                ✅ Completed
                <span className="filter-count">{counts.completed}</span>
              </button>
              <button 
                className={`filter-btn ${filter === 'pending' ? 'active' : ''}`}
                onClick={() => handleFilterChange('pending')}
              >
                ⏳ Pending
                <span className="filter-count">{counts.pending}</span>
              </button>
              <button 
                className={`filter-btn ${filter === 'failed' ? 'active' : ''}`}
                onClick={() => handleFilterChange('failed')}
              >
                ❌ Failed
                <span className="filter-count">{counts.failed}</span>
              </button>
            </div>
            <input
              type="text"
              className="search-input"
              placeholder="Search by code, type..."
              value={searchTerm}
              onChange={handleSearch}
            />
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="error-message">{errorMessage}</div>
          )}

          {/* Table */}
          <div className="table-wrapper">
            <div className="table-scroll">
              {loading ? (
                <div className="loading-skeleton">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="skeleton-row">
                      <div className="skeleton-cell"></div>
                      <div className="skeleton-cell"></div>
                      <div className="skeleton-cell"></div>
                      <div className="skeleton-cell"></div>
                      <div className="skeleton-cell"></div>
                    </div>
                  ))}
                </div>
              ) : filteredPayments.length > 0 ? (
                <table className="payments-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Date</th>
                      <th>Membership</th>
                      <th>Type</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Method</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPayments.map(renderPaymentRow)}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">💳</div>
                  <div className="empty-title">No Payments Found</div>
                  <div className="empty-subtitle">
                    {searchTerm || filter !== 'all' 
                      ? 'Try adjusting your filters or search terms.'
                      : 'You haven\'t made any payments yet.'}
                  </div>
                </div>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="page-btn"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  ←
                </button>
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i}
                    className={`page-btn ${currentPage === i + 1 ? 'active' : ''}`}
                    onClick={() => setCurrentPage(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  className="page-btn"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Payment Detail Modal */}
        {showModal && selectedPayment && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Payment Details</h2>
                <button className="modal-close" onClick={closeModal}>✕</button>
              </div>

              <div className="modal-body">
                <div className="detail-row">
                  <span className="detail-label">Payment Code</span>
                  <span className="detail-value">{selectedPayment.code}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Date</span>
                  <span className="detail-value">{selectedPayment.date}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Membership Type</span>
                  <span className="detail-value">{selectedPayment.membership_type}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Payment Type</span>
                  <span className="detail-value">{selectedPayment.type}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Amount</span>
                  <span className="detail-value">{formatCurrency(selectedPayment.amount)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Paid Amount</span>
                  <span className="detail-value">{formatCurrency(selectedPayment.paid_amount || selectedPayment.amount)}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Status</span>
                  <span className="detail-value">
                    <span className={`status-badge status-${getStatusBadge(selectedPayment.status_code)}`}>
                      {getStatusIcon(selectedPayment.status_code)} {selectedPayment.status}
                    </span>
                  </span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Payment Method</span>
                  <span className="detail-value">{selectedPayment.method}</span>
                </div>
              </div>

              <div className="modal-footer">
                <button className="btn-close-modal" onClick={closeModal}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
};

export default MemberPayments;