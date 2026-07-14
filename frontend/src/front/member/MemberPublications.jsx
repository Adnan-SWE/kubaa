// src/front/member/MemberPublications.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { getPublications, uploadPublication, deletePublication } from '../../api/memberApi';

const MemberPublications = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  
  const [publications, setPublications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');

  // ─── Fetch Publications ──────────────────────────────────────────────

  useEffect(() => {
    fetchPublications();
  }, []);

  const fetchPublications = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const result = await getPublications();
      if (result.success) {
        setPublications(result.data || []);
      } else {
        setErrorMessage('Failed to load publications');
      }
    } catch (error) {
      console.error('Error fetching publications:', error);
      setErrorMessage('Failed to load publications. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ─── File Upload ─────────────────────────────────────────────────────

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/rtf',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ];
    
    if (!allowedTypes.includes(file.type)) {
      setFileError('Please upload a valid file (PDF, DOC, DOCX, RTF, PPT)');
      setSelectedFile(null);
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setFileError('File size must be less than 5MB');
      setSelectedFile(null);
      return;
    }

    setFileError('');
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setFileError('Please select a file to upload');
      return;
    }

    setUploading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const formData = new FormData();
      formData.append('publication', selectedFile);

      const result = await uploadPublication(formData);
      
      if (result.success) {
        setSuccessMessage('Publication uploaded successfully!');
        setSelectedFile(null);
        setShowUploadModal(false);
        // Refresh the list
        await fetchPublications();
        
        setTimeout(() => {
          setSuccessMessage('');
        }, 3000);
      } else {
        setErrorMessage(result.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setErrorMessage(error.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  // ─── Delete Publication ─────────────────────────────────────────────

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this publication?')) {
      return;
    }

    setDeleting(id);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const result = await deletePublication(id);
      
      if (result.success) {
        setSuccessMessage('Publication deleted successfully!');
        // Refresh the list
        await fetchPublications();
        
        setTimeout(() => {
          setSuccessMessage('');
        }, 3000);
      } else {
        setErrorMessage(result.message || 'Delete failed');
      }
    } catch (error) {
      console.error('Delete error:', error);
      setErrorMessage(error.response?.data?.message || 'Delete failed. Please try again.');
    } finally {
      setDeleting(null);
    }
  };

  // ─── Get File Icon ──────────────────────────────────────────────────

  const getFileIcon = (filename) => {
    const extension = filename.split('.').pop().toLowerCase();
    const icons = {
      pdf: '📄',
      doc: '📝',
      docx: '📝',
      rtf: '📃',
      ppt: '📊',
      pptx: '📊',
    };
    return icons[extension] || '📎';
  };

  const getFileTypeLabel = (filename) => {
    const extension = filename.split('.').pop().toLowerCase();
    const labels = {
      pdf: 'PDF',
      doc: 'Word Document',
      docx: 'Word Document',
      rtf: 'Rich Text',
      ppt: 'PowerPoint',
      pptx: 'PowerPoint',
    };
    return labels[extension] || extension.toUpperCase();
  };

  // ─── Render ──────────────────────────────────────────────────────────

  const renderPublicationCard = (pub) => (
    <div key={pub.id} className="publication-card">
      <div className="publication-icon">{getFileIcon(pub.file_name)}</div>
      <div className="publication-info">
        <div className="publication-name">{pub.file_name}</div>
        <div className="publication-meta">
          <span>{getFileTypeLabel(pub.file_name)}</span>
          <span>•</span>
          <span>Added: {pub.date_added}</span>
        </div>
      </div>
      <div className="publication-actions">
        <a 
          href={pub.file_url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="btn-view"
        >
          View
        </a>
        <button
          className="btn-delete"
          onClick={() => handleDelete(pub.id)}
          disabled={deleting === pub.id}
        >
          {deleting === pub.id ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <Header />
      
      <main className="member-publications-page">
        <style>{`
          .member-publications-page {
            min-height: 100vh;
            padding-top: 100px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
          }

          .publications-container {
            max-width: 900px;
            margin: 0 auto;
            padding: 0 20px 60px;
          }

          .publications-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 32px;
          }

          .publications-title h1 {
            font-size: 28px;
            font-weight: 800;
            color: #0f1f17;
            margin: 0 0 4px;
          }

          .publications-title p {
            color: #475a52;
            font-size: 14px;
            margin: 0;
          }

          .btn-add {
            padding: 12px 24px;
            background: #b45f06;
            color: #ffffff;
            border: none;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 8px;
          }

          .btn-add:hover {
            background: #8e4a05;
            transform: translateY(-1px);
          }

          /* ─── Stats ────────────────────────────────────────────────────── */
          .publications-stats {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            margin-bottom: 32px;
          }

          .stat-card {
            background: #ffffff;
            border-radius: 12px;
            padding: 20px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            text-align: center;
          }

          .stat-number {
            font-size: 28px;
            font-weight: 800;
            color: #0f1f17;
          }

          .stat-label {
            font-size: 13px;
            color: #7a8a82;
            font-weight: 500;
          }

          /* ─── Messages ─────────────────────────────────────────────────── */
          .success-message {
            padding: 12px 16px;
            background: rgba(31, 138, 76, 0.1);
            border: 1px solid #1f8a4c;
            color: #1f8a4c;
            border-radius: 8px;
            font-size: 14px;
            margin-bottom: 16px;
          }

          .error-message {
            padding: 12px 16px;
            background: rgba(179, 38, 30, 0.1);
            border: 1px solid #b3261e;
            color: #b3261e;
            border-radius: 8px;
            font-size: 14px;
            margin-bottom: 16px;
          }

          /* ─── Publication List ─────────────────────────────────────────── */
          .publications-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
          }

          .publication-card {
            display: flex;
            align-items: center;
            gap: 16px;
            padding: 16px 20px;
            background: #ffffff;
            border-radius: 12px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            transition: all 0.2s;
          }

          .publication-card:hover {
            border-color: rgba(180, 95, 6, 0.2);
            box-shadow: 0 2px 8px rgba(15, 42, 30, 0.06);
          }

          .publication-icon {
            font-size: 28px;
            flex-shrink: 0;
            width: 44px;
            text-align: center;
          }

          .publication-info {
            flex: 1;
            min-width: 0;
          }

          .publication-name {
            font-size: 15px;
            font-weight: 600;
            color: #0f1f17;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .publication-meta {
            font-size: 13px;
            color: #7a8a82;
            display: flex;
            gap: 8px;
            align-items: center;
          }

          .publication-actions {
            display: flex;
            gap: 8px;
            flex-shrink: 0;
          }

          .btn-view {
            padding: 6px 16px;
            background: rgba(180, 95, 6, 0.08);
            color: #b45f06;
            border: 1px solid rgba(180, 95, 6, 0.15);
            border-radius: 8px;
            font-size: 13px;
            font-weight: 600;
            text-decoration: none;
            transition: all 0.2s;
            cursor: pointer;
          }

          .btn-view:hover {
            background: rgba(180, 95, 6, 0.15);
          }

          .btn-delete {
            padding: 6px 16px;
            background: rgba(179, 38, 30, 0.08);
            color: #b3261e;
            border: 1px solid rgba(179, 38, 30, 0.15);
            border-radius: 8px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .btn-delete:hover:not(:disabled) {
            background: rgba(179, 38, 30, 0.15);
          }

          .btn-delete:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }

          /* ─── Empty State ─────────────────────────────────────────────── */
          .empty-state {
            text-align: center;
            padding: 60px 20px;
            background: #ffffff;
            border-radius: 12px;
            border: 1px solid rgba(15, 42, 30, 0.06);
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
            margin-bottom: 20px;
          }

          .empty-btn {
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

          .empty-btn:hover {
            background: #8e4a05;
          }

          /* ─── Loading ──────────────────────────────────────────────────── */
          .loading-skeleton {
            display: flex;
            flex-direction: column;
            gap: 12px;
          }

          .skeleton-item {
            height: 64px;
            background: #e8edf0;
            border-radius: 12px;
            animation: pulse 1.5s ease-in-out infinite;
          }

          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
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
            max-width: 500px;
            width: 90%;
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
            margin-bottom: 24px;
          }

          .file-upload-area {
            border: 2px dashed #dce3e0;
            border-radius: 12px;
            padding: 40px;
            text-align: center;
            cursor: pointer;
            transition: all 0.2s;
          }

          .file-upload-area:hover {
            border-color: #b45f06;
            background: rgba(180, 95, 6, 0.03);
          }

          .file-upload-area input {
            display: none;
          }

          .file-upload-icon {
            font-size: 48px;
            margin-bottom: 12px;
          }

          .file-upload-text {
            font-size: 14px;
            color: #475a52;
          }

          .file-upload-hint {
            font-size: 12px;
            color: #7a8a82;
            margin-top: 4px;
          }

          .file-selected {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 16px;
            background: rgba(31, 138, 76, 0.05);
            border: 1px solid rgba(31, 138, 76, 0.15);
            border-radius: 8px;
          }

          .file-selected-icon {
            font-size: 24px;
          }

          .file-selected-info {
            flex: 1;
          }

          .file-selected-name {
            font-size: 14px;
            font-weight: 500;
            color: #0f1f17;
          }

          .file-selected-size {
            font-size: 12px;
            color: #7a8a82;
          }

          .file-error {
            color: #b3261e;
            font-size: 13px;
            margin-top: 8px;
          }

          .modal-actions {
            display: flex;
            gap: 12px;
            justify-content: flex-end;
          }

          .btn-cancel {
            padding: 10px 24px;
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

          .btn-upload {
            padding: 10px 32px;
            background: #b45f06;
            color: #ffffff;
            border: none;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .btn-upload:hover:not(:disabled) {
            background: #8e4a05;
          }

          .btn-upload:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }

          /* ─── Responsive ──────────────────────────────────────────────── */
          @media (max-width: 768px) {
            .publications-header {
              flex-direction: column;
              align-items: flex-start;
              gap: 12px;
            }

            .btn-add {
              width: 100%;
              justify-content: center;
            }

            .publications-stats {
              grid-template-columns: 1fr 1fr;
            }

            .publication-card {
              flex-wrap: wrap;
            }

            .publication-actions {
              width: 100%;
              justify-content: flex-end;
            }

            .modal-content {
              padding: 24px;
            }
          }

          @media (max-width: 480px) {
            .publications-stats {
              grid-template-columns: 1fr;
            }

            .publication-actions {
              flex-direction: column;
              width: 100%;
            }

            .publication-actions button,
            .publication-actions a {
              width: 100%;
              text-align: center;
            }

            .file-upload-area {
              padding: 24px;
            }
          }
        `}</style>

        <div className="publications-container">
          {/* Header */}
          <div className="publications-header">
            <div className="publications-title">
              <h1>My Publications</h1>
              <p>Manage your research publications and documents</p>
            </div>
            <button className="btn-add" onClick={() => setShowUploadModal(true)}>
              <span>+</span> Add Publication
            </button>
          </div>

          {/* Stats */}
          <div className="publications-stats">
            <div className="stat-card">
              <div className="stat-number">{publications.length}</div>
              <div className="stat-label">Total Publications</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">
                {publications.filter(p => p.file_name?.toLowerCase().includes('.pdf')).length}
              </div>
              <div className="stat-label">PDF Documents</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">
                {publications.filter(p => 
                  p.file_name?.toLowerCase().includes('.doc') || 
                  p.file_name?.toLowerCase().includes('.docx')
                ).length}
              </div>
              <div className="stat-label">Word Documents</div>
            </div>
          </div>

          {/* Messages */}
          {successMessage && (
            <div className="success-message">{successMessage}</div>
          )}
          {errorMessage && (
            <div className="error-message">{errorMessage}</div>
          )}

          {/* Publications List */}
          {loading ? (
            <div className="loading-skeleton">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-item"></div>
              ))}
            </div>
          ) : publications.length > 0 ? (
            <div className="publications-list">
              {publications.map(renderPublicationCard)}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📚</div>
              <div className="empty-title">No Publications Yet</div>
              <div className="empty-subtitle">
                Share your research and publications with fellow alumni.
              </div>
              <button className="empty-btn" onClick={() => setShowUploadModal(true)}>
                Upload Your First Publication
              </button>
            </div>
          )}
        </div>

        {/* Upload Modal */}
        {showUploadModal && (
          <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Upload Publication</h2>
                <button className="modal-close" onClick={() => setShowUploadModal(false)}>
                  ✕
                </button>
              </div>

              <div className="modal-body">
                <div 
                  className="file-upload-area"
                  onClick={() => document.getElementById('fileInput').click()}
                >
                  <input
                    id="fileInput"
                    type="file"
                    accept=".pdf,.doc,.docx,.rtf,.ppt,.pptx"
                    onChange={handleFileSelect}
                  />
                  {selectedFile ? (
                    <div className="file-selected">
                      <span className="file-selected-icon">📄</span>
                      <div className="file-selected-info">
                        <div className="file-selected-name">{selectedFile.name}</div>
                        <div className="file-selected-size">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="file-upload-icon">📤</div>
                      <div className="file-upload-text">
                        Click to select a file or drag and drop
                      </div>
                      <div className="file-upload-hint">
                        Supports: PDF, DOC, DOCX, RTF, PPT (Max 5MB)
                      </div>
                    </>
                  )}
                </div>
                {fileError && <div className="file-error">{fileError}</div>}
              </div>

              <div className="modal-actions">
                <button className="btn-cancel" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button 
                  className="btn-upload" 
                  onClick={handleUpload}
                  disabled={!selectedFile || uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload'}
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

export default MemberPublications;