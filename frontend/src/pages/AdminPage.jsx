import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import { useAuthStore } from '../store/authStore'
import OverviewTab from '../components/admin/OverviewTab'
import DocumentsTab from '../components/admin/DocumentsTab'
import UsersTab from '../components/admin/UsersTab'
import './AdminPage.css'

export default function AdminPage() {
  const user = useAuthStore(s => s.user)
  const { logout } = useAuthStore()
  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchStats = () => {
    setLoading(true)
    api.adminStats().then(setStats).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { fetchStats() }, [])

  const tabs = [
    { id: 'overview', label: '📊 Overview', icon: '📊' },
    { id: 'documents', label: '📄 Documents', icon: '📄' },
    { id: 'users', label: '👥 Users', icon: '👥' },
  ]

  return (
    <div className="admin-layout">
      {/* ── Sidebar ── */}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-icon">🧠</span>
          <span className="admin-brand-text">RAG Admin</span>
        </div>

        <nav className="admin-nav">
          {tabs.map(t => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              className={`admin-nav-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span className="nav-icon">{t.icon}</span>
              <span>{t.label.split(' ').slice(1).join(' ')}</span>
            </button>
          ))}
        </nav>

        <div className="admin-user-card">
          <div className="admin-avatar">{user?.full_name?.[0]?.toUpperCase() || 'A'}</div>
          <div>
            <div className="admin-user-name">{user?.full_name || 'Admin'}</div>
            <div className="admin-user-email">{user?.email}</div>
          </div>
          <button className="admin-logout-btn" onClick={logout} title="Logout">⏏</button>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main className="admin-main">
        <div className="admin-topbar">
          <div>
            <h1 className="admin-page-title">
              {tabs.find(t => t.id === tab)?.label}
            </h1>
            <p className="admin-page-sub">
              {tab === 'overview' && 'System-wide statistics and analytics'}
              {tab === 'documents' && 'Upload and manage knowledge base documents'}
              {tab === 'users' && 'Manage registered users and their access'}
            </p>
          </div>
          <button className="admin-refresh-btn" onClick={fetchStats}>↻ Refresh</button>
        </div>

        <div className="admin-content">
          {loading && !stats ? (
            <div className="admin-loading">
              <div className="admin-spinner" />
              <p>Loading dashboard…</p>
            </div>
          ) : (
            <>
              {tab === 'overview' && <OverviewTab stats={stats} />}
              {tab === 'documents' && <DocumentsTab stats={stats} onRefresh={fetchStats} />}
              {tab === 'users' && <UsersTab stats={stats} onRefresh={fetchStats} />}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
