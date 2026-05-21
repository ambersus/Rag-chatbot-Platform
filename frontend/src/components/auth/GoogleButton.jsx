import { useEffect, useRef } from 'react'
import { useAuth } from '../../hooks/useAuth'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

export default function GoogleButton({ onSuccess }) {
  const { googleLogin } = useAuth()
  const btnRef = useRef(null)

  useEffect(() => {
    if (!window.google || !GOOGLE_CLIENT_ID) return
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async ({ credential }) => {
        try {
          await googleLogin(credential)
          onSuccess?.()
        } catch {}
      },
    })
    window.google.accounts.id.renderButton(btnRef.current, {
      theme: 'outline',
      size: 'large',
      width: '100%',
    })
  }, [googleLogin, onSuccess])

  return <div id="google-signin-btn" ref={btnRef} style={{ margin: '1rem 0' }} />
}
