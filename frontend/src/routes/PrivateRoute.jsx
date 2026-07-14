// import { Navigate, useLocation } from 'react-router-dom'
// import { useAuth }       from '../context/AuthContext'
// import { usePermission } from '../hooks/usePermission'

// /**
//  * PrivateRoute
//  *
//  * Props:
//  *  - children   : JSX to render if authorized
//  *  - permission : optional string — if provided, user must have this permission.
//  *                 If not provided, just checks authentication.
//  *
//  * Behavior:
//  *  - Not authenticated → redirect to /login
//  *  - Authenticated but missing permission → redirect to /dashboard with a state flag
//  *    (you can read location.state.unauthorized in DashboardPage to show a toast)
//  */
// export default function PrivateRoute({ children, permission }) {
//   const { isAuthenticated, loading } = useAuth()
//   const { can }                      = usePermission()
//   const location                     = useLocation()

//   // Still loading auth state from localStorage
//   if (loading) {
//     return (
//       <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
//         <div className="loading-spinner" style={{
//           width: 40, height: 40,
//           border: '3px solid #e2e8f0',
//           borderTopColor: '#6366f1',
//           borderRadius: '50%',
//           animation: 'spin 0.8s linear infinite',
//         }} />
//       </div>
//     )
//   }

//   // Not logged in
//   if (!isAuthenticated) {
//     return <Navigate to="/login" state={{ from: location }} replace />
//   }

//   // Logged in but lacks the required permission
//   if (permission && !can(permission)) {
//     return (
//       <Navigate
//         to="/dashboard"
//         state={{ unauthorized: true, attempted: location.pathname }}
//         replace
//       />
//     )
//   }

//   return children
// }

// src/routes/PrivateRoute.jsx

import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePermission } from '../hooks/usePermission'

/**
 * PrivateRoute
 *
 * Props:
 *  - children      : JSX to render if authorized
 *  - permission    : optional string — if provided, user must have this permission.
 *  - allowedTypes  : optional array — ['admin', 'member'] to restrict access
 *  - redirectTo    : optional string — custom redirect path
 *
 * Behavior:
 *  - Not authenticated → redirect to /login
 *  - Authenticated but wrong user type → redirect to /login or specified path
 *  - Authenticated but missing permission → redirect to /dashboard with state flag
 */
export default function PrivateRoute({ 
  children, 
  permission, 
  allowedTypes = [], 
  redirectTo = '/login' 
}) {
  const { 
    isAuthenticated, 
    loading, 
    isAdmin, 
    isMember, 
    authType,
    member,
    user 
  } = useAuth()
  
  const { can } = usePermission()
  const location = useLocation()

  // Still loading auth state from localStorage
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100vh',
        background: '#f6f9f7'
      }}>
        <div className="loading-spinner" style={{
          width: 40, 
          height: 40,
          border: '3px solid #e2e8f0',
          borderTopColor: '#b45f06',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }

  // Not logged in
  if (!isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />
  }

  // ─── Check User Type (if allowedTypes is provided) ──────────────────
  if (allowedTypes.length > 0) {
    let hasAllowedType = false
    
    for (const type of allowedTypes) {
      if (type === 'admin' && isAdmin) {
        hasAllowedType = true
        break
      }
      if (type === 'member' && isMember) {
        hasAllowedType = true
        break
      }
    }

    // If user type is not allowed, redirect to appropriate page
    if (!hasAllowedType) {
      // If user is admin but trying to access member page
      if (isAdmin) {
        return <Navigate to="/admin/dashboard" replace />
      }
      // If user is member but trying to access admin page
      if (isMember) {
        return <Navigate to="/member/dashboard" replace />
      }
      // Fallback redirect to login
      return <Navigate to={redirectTo} state={{ from: location }} replace />
    }
  }

  // ─── Check Permission ──────────────────────────────────────────────
  if (permission && !can(permission)) {
    // Redirect to appropriate dashboard based on user type
    const dashboardPath = isAdmin ? '/admin/dashboard' : '/member/dashboard'
    return (
      <Navigate
        to={dashboardPath}
        state={{ unauthorized: true, attempted: location.pathname }}
        replace
      />
    )
  }

  return children
}