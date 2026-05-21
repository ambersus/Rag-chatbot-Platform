import { useEffect, useRef, useState } from 'react'
import { api } from '../../utils/api'

/* ── Simple markdown-like renderer ── */
function renderContent(text) {
  if (!text) return ''
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code style="background:rgba(99,102,241,0.15);padding:0.1em 0.35em;border-radius:4px;font-family:monospace;font-size:0.87em;">$1</code>')
    .replace(/\n/g, '<br/>')
}

/* ── Typing dots animation ── */
function TypingIndicator() {
  return (
    <div className="cw-typing">
      <div className="cw-ai-avatar">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L2 7l10 5 10-5-10-5z" fill="#818cf8"/>
          <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </div>
      <div className="cw-bubble cw-bubble-ai cw-typing-bubble">
        <span className="dot" /><span className="dot" /><span className="dot" />
      </div>
    </div>
  )
}

/* ── Source citations chip ── */
function SourceChips({ sources }) {
  const [open, setOpen] = useState(false)
  if (!sources?.length) return null
  return (
    <div className="cw-sources">
      <button className="cw-sources-toggle" onClick={() => setOpen(o => !o)}>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        {sources.length} source{sources.length > 1 ? 's' : ''}
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{transform: open?'rotate(180deg)':'rotate(0)',transition:'transform 0.2s'}}><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      {open && (
        <div className="cw-sources-list">
          {sources.map((s, i) => (
            <div key={i} className="cw-source-item">
              <span className="cw-source-score">{Math.round((s.score || 0) * 100)}%</span>
              <span className="cw-source-text">"{s.chunk_text?.slice(0, 120)}…"</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── Individual message bubble ── */
function Message({ msg, isLast }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`cw-msg-row ${isUser ? 'cw-msg-user' : 'cw-msg-ai'} ${isLast ? 'cw-msg-last' : ''}`}>
      {!isUser && (
        <div className="cw-ai-avatar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" fill="#818cf8"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>
      )}
      <div className="cw-msg-content">
        <div
          className={`cw-bubble ${isUser ? 'cw-bubble-user' : 'cw-bubble-ai'}`}
          dangerouslySetInnerHTML={{ __html: renderContent(msg.content) }}
        />
        {!isUser && <SourceChips sources={msg.sources} />}
        {msg.tokens_used > 0 && !isUser && (
          <span className="cw-token-badge">{msg.tokens_used} tokens</span>
        )}
      </div>
      {isUser && (
        <div className="cw-user-avatar">You</div>
      )}
    </div>
  )
}

/* ── Empty / welcome state ── */
function WelcomeScreen() {
  const suggestions = [
    'What are the main topics covered in the documents?',
    'Summarize the key findings',
    'What are the important definitions?',
    'Give me a brief overview',
  ]
  return (
    <div className="cw-welcome">
      <div className="cw-welcome-glow" />
      <div className="cw-welcome-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L2 7l10 5 10-5-10-5z" fill="#6366f1" opacity="0.8"/>
          <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#818cf8" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </div>
      <h2 className="cw-welcome-title">Ask anything about the documents</h2>
      <p className="cw-welcome-sub">The AI will search through all uploaded knowledge and give you accurate answers with source citations.</p>
      <div className="cw-suggestions">
        {suggestions.map((s, i) => (
          <div key={i} className="cw-suggestion">{s}</div>
        ))}
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════
   ChatWindow — main export
══════════════════════════════════════════════════════════ */
export default function ChatWindow({ sessionId, onSessionCreated }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [charCount, setCharCount] = useState(0)
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    if (!sessionId) { setMessages([]); return }
    api.getMessages(sessionId).then(setMessages).catch(() => {})
  }, [sessionId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  /* Auto-resize textarea */
  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'
  }, [input])

  const handleSend = async () => {
    const msg = input.trim()
    if (!msg || loading) return
    setInput('')
    setCharCount(0)
    setLoading(true)

    const tmpId = 'tmp-' + Date.now()
    setMessages(prev => [...prev, { id: tmpId, role: 'user', content: msg, created_at: new Date().toISOString() }])

    try {
      const res = await api.sendMessage(msg, sessionId)
      if (!sessionId) onSessionCreated?.(res.session_id)
      setMessages(prev => {
        const filtered = prev.filter(m => m.id !== tmpId)
        return [...filtered, { id: `u-${Date.now()}`, role: 'user', content: msg, created_at: new Date().toISOString() }, res.message]
      })
    } catch (err) {
      setMessages(prev => prev.filter(m => m.id !== tmpId))
      alert(`Error sending message: ${err.message || 'Backend failed'}. Check the backend terminal (uvicorn) for the exact error, such as an invalid API key or model timeout.`)
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const handleInputChange = (e) => {
    setInput(e.target.value)
    setCharCount(e.target.value.length)
  }

  return (
    <div id="chat-window" className="cw-root">

      {/* ── Header ── */}
      <div className="cw-header">
        <div className="cw-header-left">
          <div className="cw-header-dot" />
          <span className="cw-header-title">RAG Assistant</span>
        </div>
        <div className="cw-header-right">
          <span className="cw-model-badge">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            Gemini · Ready
          </span>
        </div>
      </div>

      {/* ── Messages ── */}
      <div id="messages-container" className="cw-messages">
        {messages.length === 0 ? (
          <WelcomeScreen />
        ) : (
          messages.map((m, i) => (
            <Message key={m.id || i} msg={m} isLast={i === messages.length - 1} />
          ))
        )}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* ── Input Bar ── */}
      <div id="chat-input-area" className="cw-input-bar">
        <div className="cw-input-wrap">
          <textarea
            ref={textareaRef}
            id="chat-input"
            className="cw-textarea"
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKey}
            placeholder="Ask a question… (Enter to send, Shift+Enter for new line)"
            rows={1}
            disabled={loading}
          />
          <div className="cw-input-footer">
            <span className="cw-char-count" style={{ color: charCount > 2000 ? '#f43f5e' : '#475569' }}>
              {charCount > 0 ? `${charCount} chars` : 'Shift+Enter for new line'}
            </span>
            <button
              id="send-btn"
              className={`cw-send-btn ${input.trim() && !loading ? 'active' : ''}`}
              onClick={handleSend}
              disabled={loading || !input.trim()}
            >
              {loading ? (
                <span className="cw-send-spinner" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .cw-root {
          display:flex;flex-direction:column;height:100%;
          background:#070d1f;color:#f1f5f9;
        }

        /* Header */
        .cw-header {
          display:flex;justify-content:space-between;align-items:center;
          padding:0.85rem 1.5rem;
          border-bottom:1px solid rgba(99,102,241,0.12);
          background:rgba(13,21,38,0.8);
          backdrop-filter:blur(10px);
          position:sticky;top:0;z-index:5;
        }
        .cw-header-left { display:flex;align-items:center;gap:0.6rem; }
        .cw-header-dot {
          width:8px;height:8px;border-radius:50%;background:#22c55e;
          box-shadow:0 0 6px #22c55e;animation:pulse 2s infinite;
        }
        @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.5} }
        .cw-header-title { font-size:0.9rem;font-weight:700;color:#f1f5f9; }
        .cw-model-badge {
          display:flex;align-items:center;gap:0.35rem;
          background:rgba(34,197,94,0.08);border:1px solid rgba(34,197,94,0.2);
          color:#4ade80;border-radius:99px;padding:0.25rem 0.65rem;font-size:0.72rem;font-weight:600;
        }

        /* Messages */
        .cw-messages {
          flex:1;overflow-y:auto;padding:1.5rem 1rem;
          display:flex;flex-direction:column;gap:0;
        }
        .cw-messages::-webkit-scrollbar { width:4px; }
        .cw-messages::-webkit-scrollbar-thumb { background:#1e293b;border-radius:2px; }

        /* Welcome */
        .cw-welcome {
          display:flex;flex-direction:column;align-items:center;justify-content:center;
          flex:1;text-align:center;padding:3rem 1.5rem;position:relative;
        }
        .cw-welcome-glow {
          position:absolute;width:400px;height:400px;border-radius:50%;
          background:radial-gradient(circle,rgba(99,102,241,0.06) 0%,transparent 70%);
          pointer-events:none;
        }
        .cw-welcome-icon {
          width:72px;height:72px;border-radius:20px;
          background:linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.15));
          border:1px solid rgba(99,102,241,0.25);
          display:flex;align-items:center;justify-content:center;
          margin-bottom:1.25rem;
          box-shadow:0 0 30px rgba(99,102,241,0.15);
        }
        .cw-welcome-title {
          font-size:1.35rem;font-weight:700;color:#f1f5f9;
          margin:0 0 0.6rem;background:linear-gradient(135deg,#f1f5f9,#818cf8);
          -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;
        }
        .cw-welcome-sub { font-size:0.85rem;color:#475569;max-width:440px;line-height:1.65;margin:0 0 1.75rem; }
        .cw-suggestions { display:flex;flex-wrap:wrap;gap:0.5rem;justify-content:center;max-width:560px; }
        .cw-suggestion {
          font-size:0.78rem;color:#64748b;padding:0.45rem 0.85rem;
          border:1px solid #1e293b;border-radius:99px;cursor:default;
          background:rgba(30,41,59,0.5);transition:all 0.2s;
        }
        .cw-suggestion:hover { border-color:#6366f1;color:#a5b4fc;background:rgba(99,102,241,0.08); }

        /* Message rows */
        .cw-msg-row {
          display:flex;gap:0.65rem;align-items:flex-end;
          margin-bottom:1rem;animation:fadeSlide 0.3s ease;
        }
        @keyframes fadeSlide { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:none} }
        .cw-msg-ai { flex-direction:row; }
        .cw-msg-user { flex-direction:row-reverse; }

        /* Avatars */
        .cw-ai-avatar {
          width:30px;height:30px;border-radius:8px;flex-shrink:0;
          background:linear-gradient(135deg,#1e1b4b,#312e81);
          border:1px solid rgba(99,102,241,0.3);
          display:flex;align-items:center;justify-content:center;
          box-shadow:0 2px 8px rgba(99,102,241,0.2);
        }
        .cw-user-avatar {
          width:30px;height:30px;border-radius:8px;flex-shrink:0;
          background:linear-gradient(135deg,#6366f1,#8b5cf6);
          color:#fff;font-size:0.65rem;font-weight:700;
          display:flex;align-items:center;justify-content:center;
          box-shadow:0 2px 8px rgba(99,102,241,0.3);
        }

        /* Bubbles */
        .cw-msg-content { display:flex;flex-direction:column;max-width:72%;gap:0.35rem; }
        .cw-msg-user .cw-msg-content { align-items:flex-end; }
        .cw-bubble {
          padding:0.75rem 1rem;border-radius:16px;
          font-size:0.88rem;line-height:1.65;word-break:break-word;
        }
        .cw-bubble-ai {
          background:rgba(30,41,59,0.8);
          border:1px solid rgba(99,102,241,0.12);
          color:#e2e8f0;border-radius:4px 16px 16px 16px;
          box-shadow:0 2px 12px rgba(0,0,0,0.2);
        }
        .cw-bubble-user {
          background:linear-gradient(135deg,#6366f1,#8b5cf6);
          color:#fff;border-radius:16px 4px 16px 16px;
          box-shadow:0 4px 15px rgba(99,102,241,0.35);
        }

        /* Typing */
        .cw-typing { display:flex;gap:0.65rem;align-items:flex-end;margin-bottom:1rem; }
        .cw-typing-bubble { display:flex;align-items:center;gap:0.3rem;padding:0.75rem 1rem; }
        .dot {
          width:7px;height:7px;border-radius:50%;background:#6366f1;
          animation:dotBounce 1.2s infinite;
        }
        .dot:nth-child(2) { animation-delay:0.2s; }
        .dot:nth-child(3) { animation-delay:0.4s; }
        @keyframes dotBounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }

        /* Token badge */
        .cw-token-badge {
          font-size:0.65rem;color:#334155;margin-left:0.25rem;
          background:rgba(30,41,59,0.5);padding:0.1rem 0.4rem;
          border-radius:99px;border:1px solid #1e293b;
        }

        /* Sources */
        .cw-sources { margin-top:0.1rem; }
        .cw-sources-toggle {
          display:inline-flex;align-items:center;gap:0.3rem;
          font-size:0.7rem;color:#64748b;background:rgba(30,41,59,0.5);
          border:1px solid #1e293b;border-radius:6px;padding:0.2rem 0.55rem;
          cursor:pointer;transition:all 0.15s;
        }
        .cw-sources-toggle:hover { border-color:#6366f1;color:#818cf8;background:rgba(99,102,241,0.08); }
        .cw-sources-list { margin-top:0.4rem;display:flex;flex-direction:column;gap:0.35rem; }
        .cw-source-item {
          display:flex;gap:0.5rem;align-items:flex-start;
          background:rgba(15,23,42,0.6);border:1px solid #1e293b;
          border-radius:8px;padding:0.4rem 0.65rem;
        }
        .cw-source-score {
          font-size:0.65rem;font-weight:700;color:#818cf8;
          background:rgba(99,102,241,0.15);padding:0.1rem 0.3rem;
          border-radius:4px;flex-shrink:0;white-space:nowrap;
        }
        .cw-source-text { font-size:0.72rem;color:#64748b;line-height:1.5; }

        /* Input bar */
        .cw-input-bar {
          padding:1rem 1.25rem 1.25rem;
          background:rgba(7,13,31,0.95);
          border-top:1px solid rgba(99,102,241,0.1);
          backdrop-filter:blur(10px);
        }
        .cw-input-wrap {
          background:rgba(30,41,59,0.7);
          border:1px solid #334155;
          border-radius:16px;
          padding:0.75rem 0.75rem 0.5rem 1rem;
          transition:border-color 0.2s,box-shadow 0.2s;
        }
        .cw-input-wrap:focus-within {
          border-color:rgba(99,102,241,0.6);
          box-shadow:0 0 0 3px rgba(99,102,241,0.12);
        }
        .cw-textarea {
          width:100%;background:transparent;border:none;
          color:#f1f5f9;font-size:0.9rem;font-family:inherit;
          resize:none;line-height:1.6;max-height:160px;
          overflow-y:auto;outline:none;
        }
        .cw-textarea::placeholder { color:#334155; }
        .cw-textarea::-webkit-scrollbar { width:3px; }
        .cw-textarea::-webkit-scrollbar-thumb { background:#1e293b; }
        .cw-input-footer {
          display:flex;justify-content:space-between;align-items:center;
          margin-top:0.4rem;padding-top:0.4rem;
          border-top:1px solid rgba(51,65,85,0.5);
        }
        .cw-char-count { font-size:0.68rem;transition:color 0.2s; }
        .cw-send-btn {
          width:34px;height:34px;border-radius:10px;border:none;
          background:rgba(99,102,241,0.2);color:#475569;
          display:flex;align-items:center;justify-content:center;
          cursor:not-allowed;transition:all 0.2s;flex-shrink:0;padding:0;
        }
        .cw-send-btn.active {
          background:linear-gradient(135deg,#6366f1,#8b5cf6);
          color:#fff;cursor:pointer;
          box-shadow:0 2px 12px rgba(99,102,241,0.4);
        }
        .cw-send-btn.active:hover { box-shadow:0 4px 18px rgba(99,102,241,0.6);transform:translateY(-1px); }
        .cw-send-spinner {
          width:14px;height:14px;border:2px solid rgba(255,255,255,0.3);
          border-top-color:#fff;border-radius:50%;
          animation:spin 0.7s linear infinite;
        }
        @keyframes spin { to{transform:rotate(360deg)} }
      `}</style>
    </div>
  )
}
