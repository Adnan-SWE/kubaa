// src/front/member/MemberProfile.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { useAuth } from '../../context/AuthContext';
import { updateProfile, uploadPhoto } from '../../api/memberApi';

const MemberProfile = () => {
  const { member, currentUser, updateMember, refreshMember } = useAuth();
  const navigate = useNavigate();
  
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    member_name: '',
    member_email: '',
    member_mobile: '',
    member_gender: 'Male',
    member_dob: '',
    member_bloodgroup: 'A Positive',
    memberdetail_fathername: '',
    memberdetail_mothername: '',
    memberdetail_emergencymobile: '',
    memberdetail_maritalstatus: 'Single',
    memberdetail_profession: 'Private Service',
    memberdetail_professionval1: '',
    memberdetail_professionval2: '',
    memberdetail_professionval3: '',
    memberdetail_fb: '',
    memberdetail_ln: '',
    memberdetail_tw: '',
  });

  const [profilePic, setProfilePic] = useState(null);
  const [previewPic, setPreviewPic] = useState(null);

  // ─── Initialize form with member data ──────────────────────────────
  useEffect(() => {
    const loadUserData = async () => {
      // ✅ If profile_pic is null but we have a token, refresh from API
      if (currentUser && !currentUser.profile_pic && localStorage.getItem('member_token')) {
        try {
          const refreshedUser = await refreshMember();
          if (refreshedUser) {
            setProfilePic(refreshedUser.profile_pic || null);
            setFormData({
              member_name: refreshedUser.name || refreshedUser.member_name || '',
              member_email: refreshedUser.email || refreshedUser.member_email || '',
              member_mobile: refreshedUser.mobile || refreshedUser.member_mobile || '',
              member_gender: refreshedUser.gender || refreshedUser.member_gender || 'Male',
              member_dob: refreshedUser.dob || refreshedUser.member_dob || '',
              member_bloodgroup: refreshedUser.blood_group || refreshedUser.member_bloodgroup || 'A Positive',
              memberdetail_fathername: refreshedUser.detail?.father_name || '',
              memberdetail_mothername: refreshedUser.detail?.mother_name || '',
              memberdetail_emergencymobile: refreshedUser.detail?.emergency_mobile || '',
              memberdetail_maritalstatus: refreshedUser.detail?.marital_status || 'Single',
              memberdetail_profession: refreshedUser.detail?.profession || 'Private Service',
              memberdetail_professionval1: refreshedUser.detail?.profession_details?.detail_1 || '',
              memberdetail_professionval2: refreshedUser.detail?.profession_details?.detail_2 || '',
              memberdetail_professionval3: refreshedUser.detail?.profession_details?.detail_3 || '',
              memberdetail_fb: refreshedUser.detail?.social_links?.facebook || '',
              memberdetail_ln: refreshedUser.detail?.social_links?.linkedin || '',
              memberdetail_tw: refreshedUser.detail?.social_links?.twitter || '',
            });
            return;
          }
        } catch (error) {
          console.error('Failed to refresh:', error);
        }
      }
      
      // Normal initialization
      if (currentUser) {
        console.log('Current User Data:', currentUser);
        console.log('Profile Pic URL:', currentUser.profile_pic);
        
        // ✅ Fix profile pic URL if needed
        let picUrl = currentUser.profile_pic || null;
        if (picUrl && !picUrl.startsWith('http')) {
          const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000';
          picUrl = baseUrl + picUrl;
        }
        setProfilePic(picUrl);
        
        setFormData({
          member_name: currentUser.name || currentUser.member_name || '',
          member_email: currentUser.email || currentUser.member_email || '',
          member_mobile: currentUser.mobile || currentUser.member_mobile || '',
          member_gender: currentUser.gender || currentUser.member_gender || 'Male',
          member_dob: currentUser.dob || currentUser.member_dob || '',
          member_bloodgroup: currentUser.blood_group || currentUser.member_bloodgroup || 'A Positive',
          memberdetail_fathername: currentUser.detail?.father_name || '',
          memberdetail_mothername: currentUser.detail?.mother_name || '',
          memberdetail_emergencymobile: currentUser.detail?.emergency_mobile || '',
          memberdetail_maritalstatus: currentUser.detail?.marital_status || 'Single',
          memberdetail_profession: currentUser.detail?.profession || 'Private Service',
          memberdetail_professionval1: currentUser.detail?.profession_details?.detail_1 || '',
          memberdetail_professionval2: currentUser.detail?.profession_details?.detail_2 || '',
          memberdetail_professionval3: currentUser.detail?.profession_details?.detail_3 || '',
          memberdetail_fb: currentUser.detail?.social_links?.facebook || '',
          memberdetail_ln: currentUser.detail?.social_links?.linkedin || '',
          memberdetail_tw: currentUser.detail?.social_links?.twitter || '',
        });
      }
    };
    
    loadUserData();
  }, [currentUser, refreshMember]);

  // ─── Handlers ────────────────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrorMessage('');
  };

  // ─── Photo Upload ────────────────────────────────────────────────────

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please upload an image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage('Image size must be less than 2MB');
      return;
    }

    setPreviewPic(URL.createObjectURL(file));
    setUploadingPhoto(true);
    setErrorMessage('');

    try {
      const formData = new FormData();
      formData.append('photo', file);
      
      const result = await uploadPhoto(formData);
      
      if (result.success) {
        const fullUrl = result.data.profile_pic;
        setProfilePic(fullUrl);
        
        // ✅ Update AuthContext with new profile pic
        updateMember({ 
          profile_pic: fullUrl,
          profile_pic_thumb: result.data.profile_pic_thumb 
        });
        
        setSuccessMessage('Profile photo updated successfully');
        
        setTimeout(() => {
          setSuccessMessage('');
        }, 3000);
      }
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // ─── Profile Update ─────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const result = await updateProfile(formData);
      
      if (result.success) {
        setSuccessMessage('Profile updated successfully');
        
        // ✅ Update AuthContext with new data
        const updatedUser = {
          name: formData.member_name,
          mobile: formData.member_mobile,
          gender: formData.member_gender,
          dob: formData.member_dob,
          blood_group: formData.member_bloodgroup,
          detail: {
            father_name: formData.memberdetail_fathername,
            mother_name: formData.memberdetail_mothername,
            emergency_mobile: formData.memberdetail_emergencymobile,
            marital_status: formData.memberdetail_maritalstatus,
            profession: formData.memberdetail_profession,
            profession_details: {
              detail_1: formData.memberdetail_professionval1,
              detail_2: formData.memberdetail_professionval2,
              detail_3: formData.memberdetail_professionval3,
            },
            social_links: {
              facebook: formData.memberdetail_fb,
              linkedin: formData.memberdetail_ln,
              twitter: formData.memberdetail_tw,
            }
          }
        };
        
        // ✅ Update context
        updateMember(updatedUser);
        
        // ✅ Optionally refresh from API for complete sync
        await refreshMember();
        
        setIsEditing(false);
        
        setTimeout(() => {
          setSuccessMessage('');
        }, 3000);
      }
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const renderProfileView = () => (
    <div className="profile-view">
      <div className="profile-header">
        <div className="profile-avatar-section">
          <div className="profile-avatar">
            {profilePic ? (
              <img src={profilePic} alt="Profile" />
            ) : (
              <div className="avatar-placeholder">
                {formData.member_name?.charAt(0) || 'M'}
              </div>
            )}
          </div>
          <div className="profile-name">
            <h2>{formData.member_name || 'Member'}</h2>
            <p className="member-id">Student ID: {currentUser?.student_id || 'N/A'}</p>
            <span className={`membership-badge ${currentUser?.is_active ? 'active' : 'inactive'}`}>
              {currentUser?.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
        <button className="btn-edit" onClick={() => setIsEditing(true)}>
          ✏️ Edit Profile
        </button>
      </div>

      <div className="profile-info-grid">
        {/* Personal Information */}
        <div className="info-section">
          <h3>Personal Information</h3>
          <div className="info-row">
            <span className="label">Full Name</span>
            <span className="value">{formData.member_name}</span>
          </div>
          <div className="info-row">
            <span className="label">Email</span>
            <span className="value">{formData.member_email}</span>
          </div>
          <div className="info-row">
            <span className="label">Mobile</span>
            <span className="value">{formData.member_mobile}</span>
          </div>
          <div className="info-row">
            <span className="label">Date of Birth</span>
            <span className="value">{formData.member_dob || 'N/A'}</span>
          </div>
          <div className="info-row">
            <span className="label">Gender</span>
            <span className="value">{formData.member_gender}</span>
          </div>
          <div className="info-row">
            <span className="label">Blood Group</span>
            <span className="value">{formData.member_bloodgroup}</span>
          </div>
          <div className="info-row">
            <span className="label">Marital Status</span>
            <span className="value">{formData.memberdetail_maritalstatus}</span>
          </div>
        </div>

        {/* Family Information */}
        <div className="info-section">
          <h3>Family Information</h3>
          <div className="info-row">
            <span className="label">Father's Name</span>
            <span className="value">{formData.memberdetail_fathername || 'N/A'}</span>
          </div>
          <div className="info-row">
            <span className="label">Mother's Name</span>
            <span className="value">{formData.memberdetail_mothername || 'N/A'}</span>
          </div>
          <div className="info-row">
            <span className="label">Emergency Mobile</span>
            <span className="value">{formData.memberdetail_emergencymobile || 'N/A'}</span>
          </div>
        </div>

        {/* Professional Information */}
        <div className="info-section">
          <h3>Professional Information</h3>
          <div className="info-row">
            <span className="label">Profession</span>
            <span className="value">{formData.memberdetail_profession || 'N/A'}</span>
          </div>
          <div className="info-row">
            <span className="label">Designation / Research</span>
            <span className="value">{formData.memberdetail_professionval1 || 'N/A'}</span>
          </div>
          <div className="info-row">
            <span className="label">Sector / Institute</span>
            <span className="value">{formData.memberdetail_professionval2 || 'N/A'}</span>
          </div>
          <div className="info-row">
            <span className="label">Organization / Country</span>
            <span className="value">{formData.memberdetail_professionval3 || 'N/A'}</span>
          </div>
        </div>

        {/* Social Media */}
        <div className="info-section">
          <h3>Social Media</h3>
          <div className="info-row">
            <span className="label">Facebook</span>
            <span className="value">
              {formData.memberdetail_fb ? (
                <a href={formData.memberdetail_fb} target="_blank" rel="noopener noreferrer">
                  {formData.memberdetail_fb}
                </a>
              ) : 'N/A'}
            </span>
          </div>
          <div className="info-row">
            <span className="label">LinkedIn</span>
            <span className="value">
              {formData.memberdetail_ln ? (
                <a href={formData.memberdetail_ln} target="_blank" rel="noopener noreferrer">
                  {formData.memberdetail_ln}
                </a>
              ) : 'N/A'}
            </span>
          </div>
          <div className="info-row">
            <span className="label">Twitter</span>
            <span className="value">
              {formData.memberdetail_tw ? (
                <a href={formData.memberdetail_tw} target="_blank" rel="noopener noreferrer">
                  {formData.memberdetail_tw}
                </a>
              ) : 'N/A'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderEditForm = () => (
    <form onSubmit={handleSubmit} className="profile-edit-form">
      <h2>Edit Profile</h2>
      <p className="form-subtitle">Update your personal information</p>

      {/* Photo Upload */}
      <div className="photo-upload-section">
        <div className="photo-preview">
          {previewPic ? (
            <img src={previewPic} alt="Preview" />
          ) : profilePic ? (
            <img src={profilePic} alt="Profile" />
          ) : (
            <div className="avatar-placeholder large">
              {formData.member_name?.charAt(0) || 'M'}
            </div>
          )}
        </div>
        <div className="photo-upload-actions">
          <label className="btn-upload">
            {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              disabled={uploadingPhoto}
            />
          </label>
          <small>JPG, PNG or GIF. Max 2MB</small>
        </div>
      </div>

      <div className="form-grid">
        {/* Personal Information */}
        <div className="form-section">
          <h4>Personal Information</h4>
          
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              name="member_name"
              value={formData.member_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Email *</label>
            <input
              type="email"
              name="member_email"
              value={formData.member_email}
              onChange={handleChange}
              required
              disabled
            />
            <small>Email cannot be changed</small>
          </div>

          <div className="form-group">
            <label>Mobile *</label>
            <input
              type="tel"
              name="member_mobile"
              value={formData.member_mobile}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Date of Birth</label>
              <input
                type="date"
                name="member_dob"
                value={formData.member_dob}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Gender</label>
              <select
                name="member_gender"
                value={formData.member_gender}
                onChange={handleChange}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Blood Group</label>
              <select
                name="member_bloodgroup"
                value={formData.member_bloodgroup}
                onChange={handleChange}
              >
                <option value="A Positive">A Positive</option>
                <option value="A Negative">A Negative</option>
                <option value="B Positive">B Positive</option>
                <option value="B Negative">B Negative</option>
                <option value="O Positive">O Positive</option>
                <option value="O Negative">O Negative</option>
                <option value="AB Positive">AB Positive</option>
                <option value="AB Negative">AB Negative</option>
              </select>
            </div>

            <div className="form-group">
              <label>Marital Status</label>
              <select
                name="memberdetail_maritalstatus"
                value={formData.memberdetail_maritalstatus}
                onChange={handleChange}
              >
                <option value="Single">Single</option>
                <option value="Married">Married</option>
                <option value="Widowed">Widowed</option>
                <option value="Separated">Separated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Family Information */}
        <div className="form-section">
          <h4>Family Information</h4>
          
          <div className="form-group">
            <label>Father's Name</label>
            <input
              type="text"
              name="memberdetail_fathername"
              value={formData.memberdetail_fathername}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Mother's Name</label>
            <input
              type="text"
              name="memberdetail_mothername"
              value={formData.memberdetail_mothername}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Emergency Mobile</label>
            <input
              type="tel"
              name="memberdetail_emergencymobile"
              value={formData.memberdetail_emergencymobile}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* Professional Information */}
        <div className="form-section">
          <h4>Professional Information</h4>
          
          <div className="form-group">
            <label>Profession</label>
            <select
              name="memberdetail_profession"
              value={formData.memberdetail_profession}
              onChange={handleChange}
            >
              <option value="Public Service">Public Service</option>
              <option value="Private Service">Private Service</option>
              <option value="Masters">Masters</option>
              <option value="Ph.D">Ph.D</option>
              <option value="Doctorate">Doctorate</option>
            </select>
          </div>

          <div className="form-group">
            <label>
              {formData.memberdetail_profession === 'Public Service' || 
               formData.memberdetail_profession === 'Private Service' 
                ? 'Designation' : 'Research Interest'}
            </label>
            <input
              type="text"
              name="memberdetail_professionval1"
              value={formData.memberdetail_professionval1}
              onChange={handleChange}
              placeholder={
                formData.memberdetail_profession === 'Public Service' || 
                formData.memberdetail_profession === 'Private Service'
                  ? 'Enter your designation'
                  : 'Enter your research interest'
              }
            />
          </div>

          <div className="form-group">
            <label>
              {formData.memberdetail_profession === 'Public Service' || 
               formData.memberdetail_profession === 'Private Service' 
                ? 'Sector' : 'Institute'}
            </label>
            <input
              type="text"
              name="memberdetail_professionval2"
              value={formData.memberdetail_professionval2}
              onChange={handleChange}
              placeholder={
                formData.memberdetail_profession === 'Public Service' || 
                formData.memberdetail_profession === 'Private Service'
                  ? 'Enter your sector'
                  : 'Enter your institute'
              }
            />
          </div>

          <div className="form-group">
            <label>
              {formData.memberdetail_profession === 'Public Service' ? 'Organization (N/A)' :
               formData.memberdetail_profession === 'Private Service' ? 'Organization' :
               'Country'}
            </label>
            <input
              type="text"
              name="memberdetail_professionval3"
              value={formData.memberdetail_professionval3}
              onChange={handleChange}
              placeholder={
                formData.memberdetail_profession === 'Public Service' ? 'N/A' :
                formData.memberdetail_profession === 'Private Service' ? 'Enter your organization' :
                'Enter your country'
              }
            />
          </div>
        </div>

        {/* Social Media */}
        <div className="form-section">
          <h4>Social Media</h4>
          
          <div className="form-group">
            <label>Facebook URL</label>
            <input
              type="url"
              name="memberdetail_fb"
              value={formData.memberdetail_fb}
              onChange={handleChange}
              placeholder="https://facebook.com/your-profile"
            />
          </div>

          <div className="form-group">
            <label>LinkedIn URL</label>
            <input
              type="url"
              name="memberdetail_ln"
              value={formData.memberdetail_ln}
              onChange={handleChange}
              placeholder="https://linkedin.com/in/your-profile"
            />
          </div>

          <div className="form-group">
            <label>Twitter URL</label>
            <input
              type="url"
              name="memberdetail_tw"
              value={formData.memberdetail_tw}
              onChange={handleChange}
              placeholder="https://twitter.com/your-profile"
            />
          </div>
        </div>
      </div>

      {/* Messages */}
      {successMessage && (
        <div className="success-message">{successMessage}</div>
      )}
      {errorMessage && (
        <div className="error-message">{errorMessage}</div>
      )}

      {/* Form Actions */}
      <div className="form-actions">
        <button
          type="button"
          className="btn-cancel"
          onClick={() => setIsEditing(false)}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn-save"
          disabled={loading}
        >
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );

  return (
    <>
      <Header />
      
      <main className="member-profile-page">
        <style>{`
          .member-profile-page {
            min-height: 100vh;
            padding-top: 100px;
            background: linear-gradient(160deg, #f6f9f7 0%, #e8edf0 100%);
            font-family: 'Ubuntu Sans', sans-serif;
          }

          .profile-container {
            max-width: 1000px;
            margin: 0 auto;
            padding: 0 20px 60px;
          }

          .profile-card {
            background: #ffffff;
            border-radius: 20px;
            padding: 40px;
            border: 1px solid rgba(15, 42, 30, 0.06);
            box-shadow: 0 4px 20px rgba(15, 42, 30, 0.06);
          }

          /* ── Profile View ── */
          .profile-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 32px;
            padding-bottom: 24px;
            border-bottom: 1px solid rgba(15, 42, 30, 0.06);
          }

          .profile-avatar-section {
            display: flex;
            gap: 20px;
            align-items: center;
          }

          .profile-avatar {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            overflow: hidden;
            background: #e8edf0;
            flex-shrink: 0;
          }

          .profile-avatar img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }

          .avatar-placeholder {
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #b45f06;
            color: #ffffff;
            font-size: 32px;
            font-weight: 700;
          }

          .avatar-placeholder.large {
            width: 120px;
            height: 120px;
            font-size: 48px;
          }

          .profile-name h2 {
            font-size: 24px;
            font-weight: 700;
            color: #0f1f17;
            margin: 0 0 4px;
          }

          .member-id {
            color: #7a8a82;
            font-size: 14px;
            margin: 0 0 8px;
          }

          .membership-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 100px;
            font-size: 12px;
            font-weight: 600;
          }

          .membership-badge.active {
            background: rgba(31, 138, 76, 0.1);
            color: #1f8a4c;
          }

          .membership-badge.inactive {
            background: rgba(179, 38, 30, 0.1);
            color: #b3261e;
          }

          .btn-edit {
            padding: 10px 24px;
            background: #b45f06;
            color: #ffffff;
            border: none;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .btn-edit:hover {
            background: #8e4a05;
            transform: translateY(-1px);
          }

          .profile-info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
          }

          .info-section {
            background: #f6f9f7;
            border-radius: 12px;
            padding: 20px;
          }

          .info-section h3 {
            font-size: 14px;
            font-weight: 700;
            color: #b45f06;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin: 0 0 16px;
            padding-bottom: 8px;
            border-bottom: 1px solid rgba(15, 42, 30, 0.06);
          }

          .info-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid rgba(15, 42, 30, 0.04);
          }

          .info-row:last-child {
            border-bottom: none;
          }

          .info-row .label {
            color: #7a8a82;
            font-size: 13px;
          }

          .info-row .value {
            color: #0f1f17;
            font-size: 13px;
            font-weight: 500;
            text-align: right;
          }

          .info-row .value a {
            color: #b45f06;
            text-decoration: none;
          }

          .info-row .value a:hover {
            text-decoration: underline;
          }

          /* ── Edit Form ── */
          .profile-edit-form h2 {
            font-size: 24px;
            font-weight: 700;
            color: #0f1f17;
            margin: 0 0 4px;
          }

          .form-subtitle {
            color: #7a8a82;
            font-size: 14px;
            margin-bottom: 24px;
          }

          .photo-upload-section {
            display: flex;
            gap: 24px;
            align-items: center;
            padding: 20px;
            background: #f6f9f7;
            border-radius: 12px;
            margin-bottom: 24px;
          }

          .photo-preview {
            width: 100px;
            height: 100px;
            border-radius: 50%;
            overflow: hidden;
            background: #e8edf0;
            flex-shrink: 0;
          }

          .photo-preview img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }

          .photo-upload-actions {
            display: flex;
            flex-direction: column;
            gap: 4px;
          }

          .btn-upload {
            display: inline-block;
            padding: 8px 20px;
            background: #e8edf0;
            color: #0f1f17;
            border-radius: 8px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .btn-upload:hover {
            background: #dce3e0;
          }

          .btn-upload input {
            display: none;
          }

          .photo-upload-actions small {
            color: #7a8a82;
            font-size: 12px;
          }

          .form-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
          }

          .form-section {
            background: #f6f9f7;
            border-radius: 12px;
            padding: 20px;
          }

          .form-section h4 {
            font-size: 14px;
            font-weight: 700;
            color: #b45f06;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin: 0 0 16px;
            padding-bottom: 8px;
            border-bottom: 1px solid rgba(15, 42, 30, 0.06);
          }

          .form-group {
            margin-bottom: 14px;
          }

          .form-group:last-child {
            margin-bottom: 0;
          }

          .form-group label {
            display: block;
            font-size: 13px;
            font-weight: 600;
            color: #0f1f17;
            margin-bottom: 4px;
          }

          .form-group input,
          .form-group select {
            width: 100%;
            padding: 8px 12px;
            border: 1px solid #dce3e0;
            border-radius: 8px;
            font-size: 14px;
            font-family: 'Ubuntu Sans', sans-serif;
            transition: border-color 0.2s;
            background: #ffffff;
          }

          .form-group input:focus,
          .form-group select:focus {
            outline: none;
            border-color: #b45f06;
            box-shadow: 0 0 0 3px rgba(180, 95, 6, 0.08);
          }

          .form-group input:disabled {
            background: #f0f3f2;
            cursor: not-allowed;
          }

          .form-group small {
            color: #7a8a82;
            font-size: 12px;
          }

          .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
          }

          .success-message {
            padding: 12px 16px;
            background: rgba(31, 138, 76, 0.1);
            border: 1px solid #1f8a4c;
            color: #1f8a4c;
            border-radius: 8px;
            font-size: 14px;
            margin: 16px 0;
          }

          .error-message {
            padding: 12px 16px;
            background: rgba(179, 38, 30, 0.1);
            border: 1px solid #b3261e;
            color: #b3261e;
            border-radius: 8px;
            font-size: 14px;
            margin: 16px 0;
          }

          .form-actions {
            display: flex;
            gap: 12px;
            justify-content: flex-end;
            margin-top: 24px;
            padding-top: 20px;
            border-top: 1px solid rgba(15, 42, 30, 0.06);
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

          .btn-save {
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

          .btn-save:hover:not(:disabled) {
            background: #8e4a05;
            transform: translateY(-1px);
          }

          .btn-save:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          @media (max-width: 768px) {
            .profile-card {
              padding: 24px;
            }

            .profile-header {
              flex-direction: column;
              gap: 16px;
            }

            .profile-avatar-section {
              width: 100%;
            }

            .btn-edit {
              width: 100%;
              justify-content: center;
            }

            .profile-info-grid {
              grid-template-columns: 1fr;
            }

            .form-grid {
              grid-template-columns: 1fr;
            }

            .form-row {
              grid-template-columns: 1fr;
            }

            .photo-upload-section {
              flex-direction: column;
              text-align: center;
            }
          }

          @media (max-width: 480px) {
            .profile-card {
              padding: 16px;
            }
          }
        `}</style>

        <div className="profile-container">
          <div className="profile-card">
            {isEditing ? renderEditForm() : renderProfileView()}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default MemberProfile;