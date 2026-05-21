import { useState } from 'react'
import { api } from '../../utils/api'

export default function UsersTab({ stats, onRefresh }) {
  const [search, setSearch] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [actionLoading, setActionLoading] = useState(null)

  const allUsers = stats?.recent_users || []
  // Note: recent_users is last 5 — we also fetch full list
  const [fullUsers, setFullUsers] = useState(null)

  const loadAll = () => {
    api.adminListUsers().then(setFullUsers).catch(() => {})
  }

  useState(() => { loadAll() }, [])

  const users = fullUsers || allUsers
  const filtered = users.filter(u =>
    (u.full_name || u.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.role || '').includes(search.toLowerCase())
  )

  const toggleActive = async (u) => {
    setActionLoading(u.id + '_toggle')
    try {
      await api.adminUpdateUser(u.id, { is_active: !(u.is_active) })
      setFeedback({ ok: true, msg: `User ${u.email} ${u.is_active ? 'deactivated' : 'activated'}.` })
      loadAll()
      onRefresh()
    } catch (err) {
      setFeedback({ ok: false, msg: err.message })
    } finally { setActionLoading(null) }
  }

  const deleteUser = async (u) => {
    if (!confirm(`Permanently delete user "${u.email}"?`)) return
    setActionLoading(u.id + '_del')
    try {
      await api.adminDeleteUser(u.id)
      setFeedback({ ok: true, msg: `User "${u.email}" deleted.` })
      loadAll()
      onRefresh()
    } catch (err) {
      setFeedback({ ok: false, msg: err.message })
    } finally { setActionLoading(null) }
  }

  const roles = stats?.user_roles || {}

  return (
    <div>
      {/* Mini stats */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { icon: '👥', v: users.length, l: 'Total Users' },
          { icon: '🔑', v: roles.admin ?? 0, l: 'Admins' },
          { icon: '👤', v: roles.user ?? 0, l: 'Regular Users' },
          { icon: '✅', v: users.filter(u => u.is_active).length, l: 'Active' },
          { icon: '🚫', v: users.filter(u => !u.is_active).length, l: 'Inactive' },
        ].map((c, i) => (
          <div key={i} className="stat-card" style={{ flex: 1, padding: '0.9rem 1rem' }}>
            <span className="stat-icon" style={{ fontSize: '1.1rem' }}>{c.icon}</span>
            <span className="stat-value" style={{ fontSize: '1.4rem' }}>{c.v}</span>
            <span className="stat-label">{c.l}</span>
          </div>
        ))}
      </div>

      {feedback && (
        <div className={feedback.ok ? 'feedback-ok' : 'feedback-err'} style={{ marginBottom: '1rem' }}>
          {feedback.msg}
        </div>
      )}

      <div className="a-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div className="a-card-title" style={{ marginBottom: 0 }}>All Users ({users.length})</div>
          <input
            placeholder="Search name, email or role…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: '220px', padding: '0.35rem 0.75rem', fontSize: '0.8rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9' }}
          />
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">👤</div><p>No users found.</p></div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table id="admin-user-table" className="a-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Auth</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u, i) => {
                  const name = u.full_name || u.name || '—'
                  const email = u.email || '—'
                  const isActive = u.is_active ?? true
                  return (
                    <tr key={u.id}>
                      <td style={{ color: '#475569', fontSize: '0.75rem' }}>{i + 1}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div style={{
                            width: 28, height: 28, borderRadius: '50%',
                            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                            color: '#fff', fontWeight: 700, fontSize: '0.75rem',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                          }}>
                            {name[0]?.toUpperCase()}
                          </div>
                          <span style={{ color: '#f1f5f9', fontWeight: 500, fontSize: '0.85rem' }}>{name}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>{email}</td>
                      <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                      <td><span className={`badge badge-${isActive ? 'active' : 'inactive'}`}>{isActive ? '✅ Active' : '🚫 Inactive'}</span></td>
                      <td style={{ fontSize: '0.75rem', color: '#64748b' }}>{u.auth_provider || 'local'}</td>
                      <td style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {(u.joined || u.created_at) ? new Date(u.joined || u.created_at).toLocaleDateString() : '—'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            id={`toggle-${u.id}`}
                            className={`btn-sm ${isActive ? 'btn-warn' : 'btn-primary'}`}
                            disabled={actionLoading === u.id + '_toggle'}
                            onClick={() => toggleActive(u)}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            id={`delete-user-${u.id}`}
                            className="btn-sm btn-danger"
                            disabled={actionLoading === u.id + '_del'}
                            onClick={() => deleteUser(u)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
