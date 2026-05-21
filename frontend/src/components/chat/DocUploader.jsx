import { useRef, useState } from 'react'
import { api } from '../../utils/api'

const ALLOWED = '.pdf,.docx,.doc,.txt,.md,.csv'

export default function DocUploader({ onUploaded }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)   // { type: 'success'|'error', message }

  const handleFile = async (file) => {
    if (!file) return
    setLoading(true)
    setResult(null)
    try {
      const doc = await api.uploadDocument(file)
      setResult({
        type: 'success',
        message: `✅ "${file.name}" uploaded! Processing in background…`,
      })
      onUploaded?.(doc)
      // Reset the file input so same file can be re-uploaded
      if (inputRef.current) inputRef.current.value = ''
    } catch (err) {
      setResult({
        type: 'error',
        message: `❌ ${err.message || 'Upload failed'}`,
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }

  return (
    <div style={{ marginTop: '1rem' }}>
      {/* Drop Zone */}
      <div
        id="doc-uploader"
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${dragging ? '#818cf8' : '#4f46e5'}`,
          borderRadius: '10px',
          padding: '1rem',
          textAlign: 'center',
          background: dragging ? 'rgba(99,102,241,0.15)' : 'rgba(99,102,241,0.07)',
          transition: 'all 0.2s',
        }}
      >
        <p style={{ margin: '0 0 0.5rem', fontSize: '0.82rem', color: '#a5b4fc' }}>
          Drop a file here or
        </p>
        <button
          id="upload-btn"
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          style={{
            background: loading ? '#4338ca' : '#6366f1',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            padding: '0.4rem 1rem',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '0.85rem',
            fontWeight: 600,
            opacity: loading ? 0.7 : 1,
            transition: 'all 0.15s',
          }}
        >
          {loading ? '⏳ Uploading…' : '📂 Browse File'}
        </button>
        <input
          ref={inputRef}
          id="file-input"
          type="file"
          accept={ALLOWED}
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />
        <p style={{ margin: '0.5rem 0 0', fontSize: '0.72rem', color: '#6b7280' }}>
          PDF · DOCX · TXT · MD · CSV
        </p>
      </div>

      {/* Feedback */}
      {result && (
        <div style={{
          marginTop: '0.5rem',
          padding: '0.5rem 0.75rem',
          borderRadius: '6px',
          fontSize: '0.78rem',
          background: result.type === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
          color: result.type === 'success' ? '#86efac' : '#fca5a5',
          border: `1px solid ${result.type === 'success' ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
          wordBreak: 'break-word',
        }}>
          {result.message}
        </div>
      )}
    </div>
  )
}
