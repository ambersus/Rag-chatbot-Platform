import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'

export default function LoginForm({ onSuccess, onSwitchToRegister }) {
  const { login, loading, error } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const user = await login(email, password)
      onSuccess?.(user)
    } catch {}
  }

  return (
    <form onSubmit={handleSubmit} id="login-form">
      <h2>Sign In</h2>
      {error && <p className="form-error">{error}</p>}
      <label>
        Email
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </label>
      <label>
        Password
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />
      </label>
      <button id="login-submit" type="submit" disabled={loading}>
        {loading ? 'Signing in…' : 'Sign In'}
      </button>
      <p>
        No account?{' '}
        <button type="button" onClick={onSwitchToRegister} className="link-btn">
          Register
        </button>
      </p>
    </form>
  )
}
