import { useRef, useState } from 'react'
import { api } from '../../utils/api'
import { formatBytes } from '../../utils/helpers'

const STATUS_BADGE = {
  ready: 'badge-ready',
  processing: 'badge-processing',
  failed: 'badge-failed',
}

const STATUS_ICON = { ready: '✅', processing: '⏳', failed: '❌' }

export default function DocumentsTab({ stats, onRefresh }) {
  const [uploading, setUploading] = useState(false)
  const [drag, setDrag] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [search, setSearch] = useState('')
  const fileRef = useRef(null)

  const docs = stats?.documents || []
  const filtered = docs.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.id.includes(search) ||
    d.type.toLowerCase().includes(search.toLowerCase())
  )

  const handleFile = async (file) => {
    if (!file) return
    setUploading(true)
    setFeedback(null)
    try {
      const doc = await api.uploadDocument(file)
      setFeedback({ ok: true, msg: `✅ "${doc.original_filename}" uploaded! Processing in background…` })
      setTimeout(onRefresh, 1500)
    } catch (err) {
      setFeedback({ ok: false, msg: `❌ ${err.message || 'Upload failed'}` })
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? This removes all embeddings too.`)) return
    try {
      await api.deleteDocument(id)
      setFeedback({ ok: true, msg: `🗑 "${name}" deleted.` })
      onRefresh()
    } catch (err) {
      setFeedback({ ok: false, msg: err.message })
    }
  }

  const totalSize = docs.reduce((s, d) => s + (d.size_bytes || 0), 0)
  const totalChunks = docs.reduce((s, d) => s + (d.chunks || 0), 0)

  return (
    <div>
      {/* Mini stats */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { icon: '📄', v: docs.length, l: 'Total Files' },
          { icon: '🧩', v: totalChunks, l: 'Total Chunks' },
          { icon: '💾', v: formatBytes(totalSize), l: 'Storage' },
          { icon: '✅', v: docs.filter(d => d.status === 'ready').length, l: 'Ready' },
          { icon: '❌', v: docs.filter(d => d.status === 'failed').length, l: 'Failed' },
        ].map((c, i) => (
          <div key={i} className="stat-card" style={{ flex: 1, padding: '0.9rem 1rem' }}>
            <span className="stat-icon" style={{ fontSize: '1.1rem' }}>{c.icon}</span>
            <span className="stat-value" style={{ fontSize: '1.4rem' }}>{c.v}</span>
            <span className="stat-label">{c.l}</span>
          </div>
        ))}
      </div>

      {/* Upload zone */}
      <div
        className={`upload-zone ${drag ? 'drag' : ''} ${uploading ? 'uploading' : ''}`}
        onDragOver={e => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]) }}
        onClick={() => !uploading && fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.docx,.doc,.txt,.md,.csv"
          style={{ display: 'none' }}
          onChange={e => handleFile(e.target.files[0])}
        />
        <div className="upload-icon">{uploading ? '⏳' : '📂'}</div>
        <p className="upload-title">{uploading ? 'Uploading…' : 'Drag & drop or click to upload'}</p>
        <p className="upload-sub">PDF · DOCX · TXT · MD · CSV · Max 200 MB</p>
      </div>

      {feedback && (
        <div className={feedback.ok ? 'feedback-ok' : 'feedback-err'}>{feedback.msg}</div>
      )}

      {/* Document table */}
      <div className="a-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div className="a-card-title" style={{ marginBottom: 0 }}>
            All Documents ({docs.length})
          </div>
          <input
            placeholder="Search by name, ID or type…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: '220px', padding: '0.35rem 0.75rem', fontSize: '0.8rem', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9' }}
          />
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p>No documents found.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="a-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Document ID</th>
                  <th>Filename</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Chunks</th>
                  <th>Status</th>
                  <th>Uploaded</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d, i) => (
                  <tr key={d.id}>
                    <td style={{ color: '#475569', fontSize: '0.75rem' }}>{i + 1}</td>
                    <td>
                      <span className="mono-id" title={d.id}>{d.id.slice(0, 8)}…</span>
                    </td>
                    <td style={{ maxWidth: '200px' }}>
                      <span title={d.name} style={{ color: '#f1f5f9', fontWeight: 500, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {d.name}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-user">{d.type?.toUpperCase()}</span>
                    </td>
                    <td>{formatBytes(d.size_bytes)}</td>
                    <td style={{ textAlign: 'center' }}>{d.chunks}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[d.status] || ''}`}>
                        {STATUS_ICON[d.status]} {d.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                      {d.uploaded_at ? new Date(d.uploaded_at).toLocaleString() : '—'}
                    </td>
                    <td>
                      <button
                        className="btn-sm btn-danger"
                        onClick={() => handleDelete(d.id, d.name)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
