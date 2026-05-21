import { useState } from 'react'
import LoginForm from '../components/auth/LoginForm'
import RegisterForm from '../components/auth/RegisterForm'
import GoogleButton from '../components/auth/GoogleButton'
import { useNavigate } from 'react-router-dom'

export default function AuthPage() {
  const [role, setRole] = useState('user')          // 'user' | 'admin'
  const [mode, setMode] = useState('login')         // 'login' | 'register'
  const navigate = useNavigate()

  const handleSuccess = (user) => navigate(user?.role === 'admin' ? '/admin' : '/chat')

  return (
    <main id="auth-page" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div style={{ width: '100%', maxWidth: 420, padding: '2rem', background: 'var(--surface)', borderRadius: '16px', boxShadow: '0 25px 50px rgba(0,0,0,0.4)' }}>

        {/* Role Tabs */}
        <div id="role-tabs" style={{ display: 'flex', marginBottom: '1.5rem', background: 'var(--surface2)', borderRadius: '10px', padding: '4px', gap: '4px' }}>
          {[
            { value: 'user', label: '👤 User' },
            { value: 'admin', label: '🔑 Admin' },
          ].map(tab => (
            <button
              key={tab.value}
              id={`role-tab-${tab.value}`}
              type="button"
              onClick={() => { setRole(tab.value); setMode('login') }}
              style={{
                flex: 1,
                padding: '0.5rem',
                borderRadius: '8px',
                background: role === tab.value ? 'var(--accent)' : 'transparent',
                color: role === tab.value ? '#fff' : 'var(--text-muted)',
                fontWeight: role === tab.value ? 600 : 400,
                fontSize: '0.9rem',
                transition: 'all 0.2s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Role description */}
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem', textAlign: 'center' }}>
          {role === 'admin'
            ? '🗂️ Admins upload & manage documents'
            : '💬 Users can chat with uploaded documents'}
        </p>

        {/* Auth Forms */}
        {mode === 'login' ? (
          <>
            <LoginForm onSuccess={handleSuccess} onSwitchToRegister={() => setMode('register')} />
            <GoogleButton onSuccess={handleSuccess} />
          </>
        ) : (
          <RegisterForm
            defaultRole={role}
            onSuccess={() => setMode('login')}
            onSwitchToLogin={() => setMode('login')}
          />
        )}
      </div>
    </main>
  )
}
