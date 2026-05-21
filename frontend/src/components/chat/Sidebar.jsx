import { useEffect, useState } from 'react'
import { api } from '../../utils/api'
import { useAuthStore } from '../../store/authStore'

function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export default function Sidebar({ currentSession, onSelectSession, onNewChat, onRefresh }) {
  const user = useAuthStore(s => s.user)
  const { logout } = useAuthStore()
  const [sessions, setSessions] = useState([])
  const [deleting, setDeleting] = useState(null)
  const [searchQ, setSearchQ] = useState('')

  useEffect(() => {
    api.listSessions().then(setSessions).catch(() => {})
  }, [onRefresh])

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (!confirm('Delete this chat?')) return
    setDeleting(id)
    try {
      await api.deleteSession(id)
      setSessions(prev => prev.filter(s => s.id !== id))
      if (currentSession === id) onNewChat()
    } finally { setDeleting(null) }
  }

  const filtered = sessions.filter(s =>
    s.title?.toLowerCase().includes(searchQ.toLowerCase())
  )

  return (
    <div className="sidebar">
      {/* Brand */}
      <div className="sb-brand">
        <div className="sb-brand-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" fill="#818cf8" opacity="0.9"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>
        <span className="sb-brand-name">RAG Chat</span>
        <span className="sb-badge">AI</span>
      </div>

      {/* New Chat Button */}
      <div className="sb-new-wrap">
        <button id="new-chat-btn" className="sb-new-btn" onClick={onNewChat}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          New Chat
        </button>
      </div>

      {/* Search */}
      {sessions.length > 3 && (
        <div className="sb-search-wrap">
          <svg className="sb-search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            className="sb-search"
            placeholder="Search chats…"
            value={searchQ}
            onChange={e => setSearchQ(e.target.value)}
          />
        </div>
      )}

      {/* Session List */}
      <div className="sb-sessions">
        {filtered.length === 0 ? (
          <div className="sb-empty">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth="1.5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
            <p>No chats yet.<br/>Start a conversation!</p>
          </div>
        ) : (
          <ul className="sb-list">
            {filtered.map(s => (
              <li key={s.id} className={`sb-item ${s.id === currentSession ? 'active' : ''}`}>
                <button
                  id={`session-${s.id}`}
                  className="sb-item-btn"
                  onClick={() => onSelectSession(s.id)}
                >
                  <span className="sb-item-icon">💬</span>
                  <span className="sb-item-content">
                    <span className="sb-item-title">{s.title || 'Untitled Chat'}</span>
                    <span className="sb-item-time">{timeAgo(s.updated_at)}</span>
                  </span>
                </button>
                <button
                  className="sb-item-del"
                  onClick={e => handleDelete(e, s.id)}
                  disabled={deleting === s.id}
                  title="Delete"
                >
                  {deleting === s.id ? '…' : '✕'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* User Footer */}
      <div className="sb-footer">
        <div className="sb-user-avatar">{user?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}</div>
        <div className="sb-user-info">
          <span className="sb-user-name">{user?.full_name || 'You'}</span>
          <span className="sb-user-role">User Account</span>
        </div>
        <button className="sb-logout" onClick={logout} title="Sign out">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        </button>
      </div>

      <style>{`
        .sidebar {
          display: flex; flex-direction: column; height: 100%;
          color: #f1f5f9; overflow: hidden;
        }
        .sb-brand {
          display: flex; align-items: center; gap: 0.6rem;
          padding: 1.1rem 1rem 1rem;
          border-bottom: 1px solid rgba(99,102,241,0.1);
        }
        .sb-brand-logo {
          width: 34px; height: 34px; border-radius: 8px;
          background: linear-gradient(135deg,#1e1b4b,#312e81);
          display:flex;align-items:center;justify-content:center;
          border: 1px solid rgba(99,102,241,0.3);
        }
        .sb-brand-name { font-size:0.95rem;font-weight:700;color:#f1f5f9;flex:1; }
        .sb-badge {
          font-size:0.6rem;font-weight:700;padding:0.15rem 0.45rem;
          background:linear-gradient(135deg,#6366f1,#8b5cf6);
          border-radius:99px;color:#fff;letter-spacing:0.05em;
        }
        .sb-new-wrap { padding: 0.85rem 0.85rem 0.5rem; }
        .sb-new-btn {
          width:100%;display:flex;align-items:center;justify-content:center;gap:0.5rem;
          padding:0.6rem;border-radius:10px;border:none;
          background:linear-gradient(135deg,#6366f1,#8b5cf6);
          color:#fff;font-size:0.85rem;font-weight:600;cursor:pointer;
          transition:all 0.2s;letter-spacing:0.02em;
          box-shadow:0 2px 12px rgba(99,102,241,0.35);
        }
        .sb-new-btn:hover { opacity:0.9; transform:translateY(-1px); box-shadow:0 4px 16px rgba(99,102,241,0.5); }
        .sb-search-wrap {
          position:relative;margin:0 0.85rem 0.5rem;
        }
        .sb-search-icon { position:absolute;left:0.6rem;top:50%;transform:translateY(-50%); }
        .sb-search {
          width:100%;background:#0f172a;border:1px solid #1e293b;border-radius:8px;
          color:#f1f5f9;font-size:0.78rem;padding:0.4rem 0.75rem 0.4rem 1.8rem;
        }
        .sb-search:focus { border-color:#6366f1;outline:none; }
        .sb-sessions { flex:1;overflow-y:auto;padding:0.25rem 0.5rem; }
        .sb-sessions::-webkit-scrollbar { width:3px; }
        .sb-sessions::-webkit-scrollbar-thumb { background:#1e293b;border-radius:2px; }
        .sb-empty { text-align:center;padding:2.5rem 1rem;color:#334155; }
        .sb-empty p { font-size:0.78rem;margin-top:0.75rem;line-height:1.6;color:#475569; }
        .sb-list { list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px; }
        .sb-item { display:flex;align-items:center;gap:0;border-radius:8px;overflow:hidden;position:relative;transition:background 0.15s; }
        .sb-item:hover { background:rgba(99,102,241,0.08); }
        .sb-item.active { background:rgba(99,102,241,0.15);border:1px solid rgba(99,102,241,0.25); }
        .sb-item-btn {
          flex:1;display:flex;align-items:center;gap:0.5rem;
          padding:0.55rem 0.6rem;background:none;border:none;
          color:#f1f5f9;cursor:pointer;text-align:left;min-width:0;
        }
        .sb-item-icon { font-size:0.8rem;opacity:0.5;flex-shrink:0; }
        .sb-item-content { display:flex;flex-direction:column;min-width:0;flex:1; }
        .sb-item-title { font-size:0.82rem;font-weight:500;color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
        .sb-item.active .sb-item-title { color:#f1f5f9; }
        .sb-item-time { font-size:0.67rem;color:#475569;margin-top:0.1rem; }
        .sb-item-del {
          opacity:0;padding:0.3rem 0.5rem;background:none;border:none;
          color:#475569;cursor:pointer;font-size:0.7rem;flex-shrink:0;
          transition:opacity 0.15s,color 0.15s;
        }
        .sb-item:hover .sb-item-del { opacity:1; }
        .sb-item-del:hover { color:#f43f5e; }
        .sb-footer {
          display:flex;align-items:center;gap:0.65rem;
          padding:0.85rem 1rem;border-top:1px solid rgba(99,102,241,0.1);
          background:#0b1120;
        }
        .sb-user-avatar {
          width:32px;height:32px;border-radius:50%;flex-shrink:0;
          background:linear-gradient(135deg,#6366f1,#8b5cf6);
          color:#fff;font-weight:700;font-size:0.85rem;
          display:flex;align-items:center;justify-content:center;
        }
        .sb-user-info { flex:1;min-width:0; }
        .sb-user-name { display:block;font-size:0.78rem;font-weight:600;color:#f1f5f9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
        .sb-user-role { font-size:0.68rem;color:#475569; }
        .sb-logout {
          background:none;border:none;color:#475569;cursor:pointer;
          padding:0.3rem;border-radius:6px;transition:all 0.15s;display:flex;
        }
        .sb-logout:hover { color:#f43f5e;background:rgba(244,63,94,0.1); }
      `}</style>
    </div>
  )
}
