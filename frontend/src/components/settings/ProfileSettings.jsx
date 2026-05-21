import { useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import { api } from '../../utils/api'

export default function ProfileSettings() {
  const { user, refreshUser } = useAuthStore()
  const [form, setForm] = useState({ full_name: user?.full_name || '', theme: user?.theme || 'light', accent_color: user?.accent_color || '#6366f1' })
  const [saved, setSaved] = useState(false)

  const handleSave = async (e) => {
    e.preventDefault()
    await api.updateProfile(form)
    await refreshUser()
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <form id="profile-settings-form" onSubmit={handleSave}>
      <h3>Profile</h3>
      <label>
        Full Name
        <input id="profile-name" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
      </label>
      <label>
        Theme
        <select id="profile-theme" value={form.theme} onChange={e => setForm({ ...form, theme: e.target.value })}>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="custom">Custom</option>
        </select>
      </label>
      <label>
        Accent Color
        <input id="profile-accent" type="color" value={form.accent_color} onChange={e => setForm({ ...form, accent_color: e.target.value })} />
      </label>
      <button id="profile-save-btn" type="submit">Save Changes</button>
      {saved && <p style={{ color: 'green' }}>Saved!</p>}
    </form>
  )
}
