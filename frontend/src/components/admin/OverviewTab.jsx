import { formatBytes } from '../../utils/helpers'

const TYPE_COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6']

function DonutChart({ segments, total, label }) {
  const r = 38
  const circ = 2 * Math.PI * r
  let offset = 0

  return (
    <div className="donut-wrap">
      <div className="donut">
        <svg width="100" height="100" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={r} fill="none" stroke="#0f172a" strokeWidth="14" />
          {segments.map((seg, i) => {
            const dash = (seg.value / total) * circ
            const gap = circ - dash
            const el = (
              <circle
                key={i}
                cx="50" cy="50" r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={-offset}
              />
            )
            offset += dash
            return el
          })}
        </svg>
        <div className="donut-center">
          <span className="donut-num">{total}</span>
          <span className="donut-sub">{label}</span>
        </div>
      </div>
      <div className="donut-legend">
        {segments.map((seg, i) => (
          <div key={i} className="legend-item">
            <span className="legend-dot" style={{ background: seg.color }} />
            {seg.label}: <strong style={{ color: '#f1f5f9', marginLeft: 2 }}>{seg.value}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

function BarChart({ items, maxVal }) {
  return (
    <div className="bar-chart">
      {items.map((item, i) => (
        <div key={i} className="bar-row">
          <span className="bar-label">{item.label}</span>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ width: maxVal ? `${(item.value / maxVal) * 100}%` : '0%', background: item.color || '#6366f1' }}
            />
          </div>
          <span className="bar-count">{item.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function OverviewTab({ stats }) {
  if (!stats) return null
  const ov = stats.overview || {}
  const docTypes = stats.doc_types || {}
  const userRoles = stats.user_roles || {}

  const formatStorage = (bytes) => {
    if (!bytes) return '0 B'
    return formatBytes(bytes)
  }

  const statCards = [
    { icon: '👥', value: ov.total_users ?? 0, label: 'Total Users', sub: `${ov.active_users ?? 0} active` },
    { icon: '📄', value: ov.total_documents ?? 0, label: 'Documents', sub: `${ov.ready_documents ?? 0} ready` },
    { icon: '🧩', value: ov.total_embeddings ?? 0, label: 'Vector Chunks', sub: 'in knowledge base' },
    { icon: '💬', value: ov.total_sessions ?? 0, label: 'Chat Sessions', sub: `${ov.total_messages ?? 0} messages` },
    { icon: '💾', value: formatStorage(ov.total_storage_bytes), label: 'Storage Used', sub: 'across all docs' },
    { icon: '❌', value: ov.failed_documents ?? 0, label: 'Failed Docs', sub: `${ov.processing_documents ?? 0} processing` },
  ]

  // Doc status donut
  const docTotal = ov.total_documents || 1
  const docSegments = [
    { label: 'Ready', value: ov.ready_documents ?? 0, color: '#22c55e' },
    { label: 'Processing', value: ov.processing_documents ?? 0, color: '#f59e0b' },
    { label: 'Failed', value: ov.failed_documents ?? 0, color: '#ef4444' },
  ].filter(s => s.value > 0)

  // User role donut
  const userTotal = ov.total_users || 1
  const userSegments = [
    { label: 'Users', value: userRoles.user ?? 0, color: '#6366f1' },
    { label: 'Admins', value: userRoles.admin ?? 0, color: '#8b5cf6' },
  ].filter(s => s.value > 0)

  // Doc type bar chart
  const maxDocType = Math.max(...Object.values(docTypes), 1)
  const typeItems = Object.entries(docTypes).map(([type, cnt], i) => ({
    label: type.toUpperCase(),
    value: cnt,
    color: TYPE_COLORS[i % TYPE_COLORS.length],
  }))

  return (
    <div>
      {/* Stat cards */}
      <div className="stat-grid">
        {statCards.map((c, i) => (
          <div key={i} className="stat-card">
            <span className="stat-icon">{c.icon}</span>
            <span className="stat-value">{c.value}</span>
            <span className="stat-label">{c.label}</span>
            <span className="stat-sub">{c.sub}</span>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="charts-row">
        <div className="a-card">
          <div className="a-card-title">Document Status</div>
          <DonutChart segments={docSegments} total={ov.total_documents ?? 0} label="docs" />
        </div>

        <div className="a-card">
          <div className="a-card-title">User Roles</div>
          <DonutChart segments={userSegments} total={ov.total_users ?? 0} label="users" />
        </div>
      </div>

      {/* Doc types bar */}
      {typeItems.length > 0 && (
        <div className="a-card" style={{ marginBottom: '1rem' }}>
          <div className="a-card-title">Documents by File Type</div>
          <BarChart items={typeItems} maxVal={maxDocType} />
        </div>
      )}

      {/* Recent users */}
      {stats.recent_users?.length > 0 && (
        <div className="a-card">
          <div className="a-card-title">Recently Joined Users</div>
          <table className="a-table">
            <thead>
              <tr>
                <th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_users.map(u => (
                <tr key={u.id}>
                  <td style={{ color: '#f1f5f9', fontWeight: 500 }}>{u.name}</td>
                  <td>{u.email}</td>
                  <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                  <td><span className={`badge badge-${u.is_active ? 'active' : 'inactive'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                  <td style={{ color: '#64748b', fontSize: '0.78rem' }}>{u.joined ? new Date(u.joined).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
