import { useState, useCallback } from 'react'
import Sidebar from '../components/chat/Sidebar'
import ChatWindow from '../components/chat/ChatWindow'
import styles from './ChatPage.module.css'

export default function ChatPage() {
  const [currentSession, setCurrentSession] = useState(null)
  const [refreshSidebar, setRefreshSidebar] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const handleNewChat = () => setCurrentSession(null)
  const handleSelectSession = (id) => {
    setCurrentSession(id)
    // Auto-close sidebar on mobile
    if (window.innerWidth < 768) setSidebarOpen(false)
  }
  const handleSessionCreated = useCallback((id) => {
    setCurrentSession(id)
    setRefreshSidebar(r => r + 1)
  }, [])

  return (
    <div className={styles.layout}>
      {/* Mobile toggle */}
      <button
        className={styles.mobileToggle}
        onClick={() => setSidebarOpen(o => !o)}
        aria-label="Toggle sidebar"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="3" y1="6" x2="21" y2="6"/>
          <line x1="3" y1="12" x2="21" y2="12"/>
          <line x1="3" y1="18" x2="21" y2="18"/>
        </svg>
      </button>

      {/* Sidebar */}
      <div className={`${styles.sidebarWrap} ${sidebarOpen ? styles.open : ''}`}>
        <div className={styles.sidebarInner}>
          <Sidebar
            currentSession={currentSession}
            onSelectSession={handleSelectSession}
            onNewChat={handleNewChat}
            onRefresh={refreshSidebar}
          />
        </div>
      </div>

      {/* Chat */}
      <main className={styles.main}>
        <ChatWindow
          sessionId={currentSession}
          onSessionCreated={handleSessionCreated}
        />
      </main>
    </div>
  )
}
