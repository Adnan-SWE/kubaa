// src/context/AuthContext.jsx

import { createContext, useContext, useEffect, useState } from 'react'
import { authApi } from '../api/authApi'
import { memberAuthApi } from '../api/memberAuthApi'

const AuthContext = createContext(null)

// ─── Response Unwrapping Helper ─────────────────────────────────────────
// memberAuthApi calls have been inconsistent about whether they resolve to
// a raw axios response ({ data: <body> }) or the already-parsed body itself
// ({ success, ... }). This mirrors the defensive unwrap memberLogin already
// used, so every consumer gets the actual JSON body no matter which shape
// the underlying api call returns.
function unwrapResponse(response) {
  let res = response
  if (res && res.data && typeof res.data === 'object') {
    res = res.data
  }
  if (res && res.data && typeof res.data === 'object') {
    res = res.data
  }
  return res
}

export function AuthProvider({ children }) {
  // Admin State
  const [user, setUser] = useState(null)
  const [roles, setRoles] = useState([])
  const [permissions, setPermissions] = useState([])

  // Member State
  const [member, setMember] = useState(null)
  const [memberRoles, setMemberRoles] = useState([])
  const [memberPermissions, setMemberPermissions] = useState([])

  // Shared State
  const [loading, setLoading] = useState(true)
  const [authType, setAuthType] = useState(null) // 'admin' | 'member' | null

  // ─── Initialize Auth from localStorage ──────────────────────────────

  useEffect(() => {
    try {
      // Check for Admin auth
      const adminToken = localStorage.getItem('auth_token')
      const adminUser = localStorage.getItem('user')
      const adminRoles = localStorage.getItem('roles')
      const adminPerms = localStorage.getItem('permissions')

      // Check for Member auth
      const memberToken = localStorage.getItem('member_token')
      const memberUser = localStorage.getItem('member_user')
      const memberRoles = localStorage.getItem('member_roles')
      const memberPerms = localStorage.getItem('member_permissions')

      // Restore Admin session
      if (adminToken && adminUser) {
        setUser(JSON.parse(adminUser))
        if (adminRoles) setRoles(JSON.parse(adminRoles))
        if (adminPerms) setPermissions(JSON.parse(adminPerms))
        setAuthType('admin')
      }
      // Restore Member session
      else if (memberToken && memberUser) {
        setMember(JSON.parse(memberUser))
        if (memberRoles) setMemberRoles(JSON.parse(memberRoles))
        if (memberPerms) setMemberPermissions(JSON.parse(memberPerms))
        setAuthType('member')
      }
    } catch (err) {
      console.error('Auth init error:', err)
      localStorage.clear()
    } finally {
      setLoading(false)
    }
  }, [])

  // ─── Admin Authentication (Keep original login function name) ──────

  /**
   * Admin Login - This is the original login function that LoginPage expects
   * IMPORTANT: Keep this named 'login' for backward compatibility
   */
  const login = async (credentials) => {
    try {
      const { data } = await authApi.login(credentials)
      const res = data?.data

      if (!res?.token) {
        throw new Error('Invalid login response: token missing')
      }

      // Clear any existing member session
      localStorage.removeItem('member_token')
      localStorage.removeItem('member_user')
      localStorage.removeItem('member_roles')
      localStorage.removeItem('member_permissions')
      setMember(null)
      setMemberRoles([])
      setMemberPermissions([])

      // Save Admin session
      localStorage.setItem('auth_token', res.token)
      localStorage.setItem('user', JSON.stringify(res.user || {}))
      localStorage.setItem('roles', JSON.stringify(res.roles || []))
      localStorage.setItem('permissions', JSON.stringify(res.permissions || []))

      // Set state
      setUser(res.user || null)
      setRoles(res.roles || [])
      setPermissions(res.permissions || [])
      setAuthType('admin')

      return res
    } catch (error) {
      console.error('Login error:', error)

      // Clear partial data on failure
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user')
      localStorage.removeItem('roles')
      localStorage.removeItem('permissions')

      setUser(null)
      setRoles([])
      setPermissions([])

      throw error
    }
  }

  /**
   * Admin Logout
   */
  const logout = async () => {
    try {
      await authApi.logout()
    } catch (err) {
      console.warn('Logout API failed, forcing local logout:', err)
    } finally {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user')
      localStorage.removeItem('roles')
      localStorage.removeItem('permissions')

      setUser(null)
      setRoles([])
      setPermissions([])
      if (authType === 'admin') setAuthType(null)
    }
  }

  // ─── Member Authentication ───────────────────────────────────────────

  const memberLogin = async (credentials) => {
  try {
    // memberAuthApi.login() already resolves to response.data (the parsed
    // JSON body: { success, message, data, requires_otp? }) — it does not
    // return the raw axios response, so no outer unwrap is needed here.
    const response = await memberAuthApi.login(credentials);

    // ✅ MFA: valid credentials no longer issue a token directly — the API
    // now sends a 6-digit OTP to the member's email first. Hand this back
    // to the caller as-is (no localStorage/session changes) so the login
    // page can redirect to the OTP verification step.
    if (response.requires_otp) {
      const otpData = (response.data && typeof response.data === 'object') ? response.data : {};

      return {
        success: true,
        requires_otp: true,
        message: response.message,
        ...otpData,
      };
    }

    let res = response;
    if (response.data && typeof response.data === 'object') {
      res = response.data;
    }

    return applyMemberSession(res);
  } catch (error) {
    console.error('Member login error:', error);
    throw error;
  }
};

/**
 * Verify the OTP sent during memberLogin() and complete the session.
 * Same response shape/side-effects as a pre-MFA successful memberLogin().
 */
const memberVerifyOtp = async (payload) => {
  try {
    const response = await memberAuthApi.verifyOtp(payload);
    let res = response;

    if (response.data && typeof response.data === 'object') {
      res = response.data;
    }

    return applyMemberSession(res);
  } catch (error) {
    console.error('Member OTP verification error:', error);
    throw error;
  }
};

/**
 * Request a new OTP for an in-progress login (does not touch session state).
 */
const memberResendOtp = async (payload) => {
  try {
    const response = await memberAuthApi.resendOtp(payload);
    return unwrapResponse(response);
  } catch (error) {
    console.error('Member OTP resend error:', error);
    throw error;
  }
};

/**
 * Shared tail of a successful member login (whether it arrived directly
 * or via OTP verification): validates the token, stores the session, and
 * updates state. Extracted from the original memberLogin so both paths
 * behave identically.
 */
const applyMemberSession = (res) => {
    const token = res.access_token || res.token;
    if (!token) {
      throw new Error('Invalid login response: token missing');
    }

    // Clear any existing admin session
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    localStorage.removeItem('roles');
    localStorage.removeItem('permissions');
    setUser(null);
    setRoles([]);
    setPermissions([]);

    // ✅ Store full user data with membership
    const userData = res.user || {};
    const fullUserData = {
      ...userData,
      membership: res.membership || {},
    };

    localStorage.setItem('member_token', token);
    localStorage.setItem('member_user', JSON.stringify(fullUserData));
    localStorage.setItem('member_roles', JSON.stringify(res.roles || []));
    localStorage.setItem('member_permissions', JSON.stringify(res.permissions || []));

    setMember(fullUserData);
    setMemberRoles(res.roles || []);
    setMemberPermissions(res.permissions || []);
    setAuthType('member');

    return res;
};

// ✅ Add this method to update member data
  const updateMember = (updatedData) => {
    if (member) {
      const updatedMember = { ...member, ...updatedData };
      setMember(updatedMember);
      
      // ✅ Also update localStorage
      const currentUser = JSON.parse(localStorage.getItem('member_user') || '{}');
      const mergedUser = { ...currentUser, ...updatedData };
      localStorage.setItem('member_user', JSON.stringify(mergedUser));
      
      console.log('✅ Member updated:', mergedUser);
      return mergedUser;
    }
    return null;
  };

  // ✅ Add method to refresh member data from API
  const refreshMember = async () => {
    try {
      const response = await memberAuthApi.getCurrentUser();
      if (response.success) {
        const data = response.data;
        const userData = data.user || {};
        
        // ✅ Store membership data along with user
        const fullUserData = {
          ...userData,
          membership: data.membership || {},
          detail: data.detail || null,
          publications: data.publications || [],
          roles: data.roles || [],
          permissions: data.permissions || [],
        };
        
        // Update localStorage
        localStorage.setItem('member_user', JSON.stringify(fullUserData));
        localStorage.setItem('member_roles', JSON.stringify(data.roles || []));
        localStorage.setItem('member_permissions', JSON.stringify(data.permissions || []));
        
        // Update state
        setMember(fullUserData);
        setMemberRoles(data.roles || []);
        setMemberPermissions(data.permissions || []);
        
        console.log('✅ Member refreshed with membership:', fullUserData);
        return fullUserData;
      }
    } catch (error) {
      console.error('Failed to refresh member:', error);
      throw error;
    }
  };

  /**
   * Member Logout
   */
  const memberLogout = async () => {
    try {
      await memberAuthApi.logout()
    } catch (err) {
      console.warn('Member logout API failed:', err)
    } finally {
      localStorage.removeItem('member_token')
      localStorage.removeItem('member_user')
      localStorage.removeItem('member_roles')
      localStorage.removeItem('member_permissions')
      setMember(null)
      setMemberRoles([])
      setMemberPermissions([])
      if (authType === 'member') setAuthType(null)
    }
  }

  /**
   * Member Registration
   */
  const memberRegister = async (userData) => {
    try {
      const { data } = await memberAuthApi.register(userData)
      return data
    } catch (error) {
      console.error('Member registration error:', error)
      throw error
    }
  }

  /**
   * Member Forgot Password - Request a reset link by email
   */
  const memberForgotPassword = async (payload) => {
    try {
      const response = await memberAuthApi.forgotPassword(payload)
      return unwrapResponse(response)
    } catch (error) {
      console.error('Member forgot password error:', error)
      throw error
    }
  }

  /**
   * Verify Reset Token - checked on Reset Password page load
   */
  const verifyResetToken = async (payload) => {
    try {
      const response = await memberAuthApi.verifyResetToken(payload)
      return unwrapResponse(response)
    } catch (error) {
      console.error('Verify reset token error:', error)
      throw error
    }
  }

  /**
   * Member Reset Password - submit new password with token
   */
  const memberResetPassword = async (payload) => {
    try {
      const response = await memberAuthApi.resetPassword(payload)
      return unwrapResponse(response)
    } catch (error) {
      console.error('Member reset password error:', error)
      throw error
    }
  }

  /**
   * Shared Logout - Clears whichever session is active
   */
  const clearAllSessions = async () => {
    if (authType === 'admin') {
      await logout()
    } else if (authType === 'member') {
      await memberLogout()
    } else {
      // Clear everything just in case
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user')
      localStorage.removeItem('roles')
      localStorage.removeItem('permissions')
      localStorage.removeItem('member_token')
      localStorage.removeItem('member_user')
      localStorage.removeItem('member_roles')
      localStorage.removeItem('member_permissions')
      setUser(null)
      setRoles([])
      setPermissions([])
      setMember(null)
      setMemberRoles([])
      setMemberPermissions([])
      setAuthType(null)
    }
  }

  // ─── Computed Values ─────────────────────────────────────────────────

  const isAuthenticated = !!(user || member)
  const isAdmin = authType === 'admin' && !!user
  const isMember = authType === 'member' && !!member

  // Get current user based on auth type
  const currentUser = isAdmin ? user : member
  const currentRoles = isAdmin ? roles : memberRoles
  const currentPermissions = isAdmin ? permissions : memberPermissions

  // ─── Context Value ────────────────────────────────────────────────────

  const value = {
    // State
    user,
    member,
    roles,
    memberRoles,
    permissions,
    memberPermissions,
    loading,
    authType,
    isAuthenticated,
    isAdmin,
    isMember,
    currentUser,
    currentRoles,
    currentPermissions,
    updateMember,
    refreshMember,

    // Admin Methods (original names preserved)
    login,          // ← This is what LoginPage expects!
    logout,         // ← Original logout

    // Member Methods
    memberLogin,
    memberVerifyOtp,
    memberResendOtp,
    memberLogout,
    memberRegister,
    memberForgotPassword,
    verifyResetToken,
    memberResetPassword,

    // Shared Methods
    clearAllSessions,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}