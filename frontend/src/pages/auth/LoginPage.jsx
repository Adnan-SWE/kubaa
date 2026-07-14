// src/pages/auth/LoginPage.jsx

import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/AuthContext'
import logo from "../../assets/images/logo.png"

export default function LoginPage() {
  // ✅ Using the original 'login' function from AuthContext
  const { login, isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  if (isAuthenticated && !authLoading) {
    return <Navigate to="/admin/dashboard" replace />
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const validate = () => {
    const errs = {}
    if (!form.email) errs.email = 'Email is required'
    if (!form.password) errs.password = 'Password is required'
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }

    setLoading(true)
    try {
      // ✅ Using the original login function
      await login(form)
      toast.success('Welcome back!')
      navigate('/admin/dashboard')
    } catch (err) {
      console.error('Login error:', err)
      const msg = err.response?.data?.message || 'Login failed'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f5f7fa',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
    }}>
      <div className="card" style={{
        width: '100%',
        maxWidth: 400,
        padding: '40px 36px',
        background: '#ffffff',
        borderRadius: '16px',
        boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <img src={logo} alt="KUBAA" style={{ width: 60, display: 'inline-block' }} />
          <h2 style={{ marginTop: 12, fontSize: 22, fontWeight: 700, color: '#0f1f17' }}>
            Admin Login
          </h2>
          <p className="text-muted" style={{ color: '#6b7a73', marginTop: 4 }}>
            Sign in to your admin dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13 }}>
              Email
            </label>
            <input
              type="email"
              name="email"
              placeholder="admin@example.com"
              value={form.email}
              onChange={handleChange}
              style={{
                width: '100%',
                padding: '10px 14px',
                border: `1.5px solid ${errors.email ? '#dc3545' : '#dce3e0'}`,
                borderRadius: 10,
                fontSize: 14,
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
            />
            {errors.email && (
              <span style={{ color: '#dc3545', fontSize: 12, marginTop: 4, display: 'block' }}>
                {errors.email}
              </span>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13 }}>
              Password
            </label>
            <input
              type="password"
              name="password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              style={{
                width: '100%',
                padding: '10px 14px',
                border: `1.5px solid ${errors.password ? '#dc3545' : '#dce3e0'}`,
                borderRadius: 10,
                fontSize: 14,
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
            />
            {errors.password && (
              <span style={{ color: '#dc3545', fontSize: 12, marginTop: 4, display: 'block' }}>
                {errors.password}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{
              width: '100%',
              padding: '12px',
              background: '#b45f06',
              color: '#ffffff',
              border: 'none',
              borderRadius: 10,
              fontSize: 15,
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 8,
              transition: 'all 0.2s',
            }}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner" style={{
                  display: 'inline-block',
                  width: 18,
                  height: 18,
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderRadius: '50%',
                  borderTopColor: '#ffffff',
                  animation: 'spin 0.6s linear infinite',
                }} />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: '#6b7a73' }}>
          <a 
            href="/forgot-password" 
            style={{ color: '#b45f06', textDecoration: 'none' }}
          >
            Forgot password?
          </a>
        </div>

        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  )
}