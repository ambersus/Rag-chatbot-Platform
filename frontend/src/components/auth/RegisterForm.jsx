import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'

export default function RegisterForm({ onSuccess, onSwitchToLogin, defaultRole = 'user' }) {
  const { register, loading, error } = useAuth()
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    admin_code: '',
  })
  const role = defaultRole

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await register(form.email, form.password, form.full_name, role, form.admin_code)
      onSuccess?.()
    } catch {}
  }

  return (
    <form onSubmit={handleSubmit} id="register-form">
      <h2>{role === 'admin' ? '🔑 Admin Registration' : '👤 Create Account'}</h2>
      {role === 'admin' && (
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          Admins can upload and manage documents.
        </p>
      )}
      {error && <p className="form-error">{error}</p>}

      <label>
        Full Name
        <input id="reg-name" name="full_name" value={form.full_name} onChange={handleChange} required />
      </label>
      <label>
        Email
        <input id="reg-email" name="email" type="email" value={form.email} onChange={handleChange} required />
      </label>
      <label>
        Password
        <input id="reg-password" name="password" type="password" value={form.password} onChange={handleChange} required />
      </label>

      {role === 'admin' && (
        <label>
          Admin Secret Code
          <input
            id="reg-admin-code"
            name="admin_code"
            type="password"
            placeholder="Enter admin secret code"
            value={form.admin_code}
            onChange={handleChange}
            required
          />
        </label>
      )}

      <button id="reg-submit" type="submit" disabled={loading}>
        {loading ? 'Creating…' : role === 'admin' ? 'Register as Admin' : 'Create Account'}
      </button>
      <p>
        Already have an account?{' '}
        <button type="button" onClick={onSwitchToLogin} className="link-btn">
          Sign In
        </button>
      </p>
    </form>
  )
}
