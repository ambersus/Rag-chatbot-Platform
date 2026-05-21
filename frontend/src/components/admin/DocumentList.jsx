import { useEffect, useState, useRef } from 'react'
import { api } from '../../utils/api'
import { formatDate, formatBytes } from '../../utils/helpers'

const STATUS_COLORS = {
  ready: '#22c55e',
  processing: '#f59e0b',
  failed: '#ef4444',
}

const STATUS_LABELS = {
  ready: '✅ Ready',
  processing: '⏳ Processing',
  failed: '❌ Failed',
}

export default function DocumentManager() {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef(null)

  const fetchDocs = () => {
    setLoading(true)
    api.adminListDocuments()
      .then(setDocs)
      .catch(() => setDocs([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchDocs()
    // Poll every 5 seconds so "processing" docs update to "ready"
    const interval = setInterval(fetchDocs, 5000)
    return () => clearInterval(interval)
  }, [])

  const handleUpload = async (file) => {
    if (!file) return
    setUploading(true)
    setUploadError('')
    setUploadSuccess('')
    try {
      const doc = await api.uploadDocument(file)
      setUploadSuccess(`"${doc.original_filename}" uploaded! Processing in background… (ID: ${doc.id})`)
      fetchDocs()
    } catch (err) {
      setUploadError(err.message || 'Upload failed')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) handleUpload(file)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleUpload(file)
  }

  const handleDelete = async (docId, name) => {
    if (!window.confirm(`Delete "${name}"? This will also remove all its vector embeddings.`)) return
    try {
      await api.deleteDocument(docId)
      setDocs(prev => prev.filter(d => d.id !== docId))
    } catch (err) {
      alert(err.message || 'Delete failed')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* ── Upload Zone ── */}
      <div
        id="doc-upload-zone"
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${dragOver ? '#6366f1' : '#cbd5e1'}`,
          borderRadius: '12px',
          padding: '2.5rem',
          textAlign: 'center',
          cursor: uploading ? 'not-allowed' : 'pointer',
          background: dragOver ? '#f0f0ff' : '#f8fafc',
          transition: 'all 0.2s',
          userSelect: 'none',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.doc,.txt,.md,.csv"
          style={{ display: 'none' }}
          onChange={handleFileChange}
          disabled={uploading}
        />
        <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📄</div>
        {uploading ? (
          <p style={{ color: '#6366f1', fontWeight: 600 }}>Uploading…</p>
        ) : (
          <>
            <p style={{ fontWeight: 600, color: '#1e293b', margin: 0 }}>
              Drag & drop a file here, or click to browse
            </p>
            <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.4rem 0 0' }}>
              Supported: PDF, DOCX, TXT, MD, CSV · Max 200 MB
            </p>
          </>
        )}
      </div>

      {/* ── Feedback Messages ── */}
      {uploadSuccess && (
        <div style={{ background: '#dcfce7', border: '1px solid #86efac', borderRadius: '8px', padding: '0.75rem 1rem', color: '#166534', fontSize: '0.9rem' }}>
          {uploadSuccess}
        </div>
      )}
      {uploadError && (
        <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '0.75rem 1rem', color: '#991b1b', fontSize: '0.9rem' }}>
          ⚠️ {uploadError}
        </div>
      )}

      {/* ── Document Table ── */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, color: '#1e293b' }}>
            Uploaded Documents ({docs.length})
          </h3>
          <button
            id="doc-refresh-btn"
            onClick={fetchDocs}
            style={{ background: 'none', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '0.3rem 0.8rem', cursor: 'pointer', fontSize: '0.85rem', color: '#475569' }}
          >
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <p style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>Loading documents…</p>
        ) : docs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8', border: '1px dashed #e2e8f0', borderRadius: '8px' }}>
            <p style={{ fontSize: '1.5rem', margin: '0 0 0.5rem' }}>📭</p>
            <p style={{ margin: 0 }}>No documents uploaded yet.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table id="admin-doc-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  {['Document ID', 'Filename', 'Type', 'Size', 'Status', 'Chunks', 'Uploaded', 'Action'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '0.6rem 0.75rem', borderBottom: '2px solid #e2e8f0', color: '#475569', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {docs.map((d, i) => (
                  <tr key={d.id} style={{ background: i % 2 === 0 ? '#fff' : '#f8fafc' }}>
                    <td style={{ padding: '0.6rem 0.75rem', fontFamily: 'monospace', fontSize: '0.75rem', color: '#6366f1', whiteSpace: 'nowrap' }} title={d.id}>
                      {d.id.slice(0, 8)}…
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem', fontWeight: 500, maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={d.original_filename}>
                      {d.original_filename}
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem' }}>
                      <span style={{ background: '#e0e7ff', color: '#3730a3', borderRadius: '4px', padding: '0.1rem 0.4rem', fontSize: '0.78rem', fontWeight: 600 }}>
                        {d.file_type.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem', whiteSpace: 'nowrap' }}>{formatBytes(d.file_size_bytes)}</td>
                    <td style={{ padding: '0.6rem 0.75rem', whiteSpace: 'nowrap' }}>
                      <span style={{ color: STATUS_COLORS[d.status] || '#64748b', fontWeight: 600 }}>
                        {STATUS_LABELS[d.status] || d.status}
                      </span>
                      {d.status === 'failed' && d.error_message && (
                        <div style={{ fontSize: '0.7rem', color: '#ef4444', marginTop: '0.2rem' }} title={d.error_message}>
                          {d.error_message.slice(0, 60)}…
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>{d.chunk_count}</td>
                    <td style={{ padding: '0.6rem 0.75rem', whiteSpace: 'nowrap', fontSize: '0.82rem', color: '#64748b' }}>{formatDate(d.created_at)}</td>
                    <td style={{ padding: '0.6rem 0.75rem' }}>
                      <button
                        id={`doc-delete-${d.id}`}
                        onClick={() => handleDelete(d.id, d.original_filename)}
                        style={{ background: '#fee2e2', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: '6px', padding: '0.25rem 0.6rem', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 }}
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
