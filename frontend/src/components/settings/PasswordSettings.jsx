import { useState } from 'react'
import { api } from '../../utils/api'

export default function PasswordSettings() {
  const [form, setForm] = useState({ old: '', new: '', confirm: '' })
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (form.new !== form.confirm) { setError('Passwords do not match'); return }
    try {
      await api.changePassword(form.old, form.new)
      setSuccess(true)
      setForm({ old: '', new: '', confirm: '' })
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form id="password-settings-form" onSubmit={handleSubmit}>
      <h3>Change Password</h3>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {success && <p style={{ color: 'green' }}>Password updated!</p>}
      <label>Current Password <input id="pw-old" type="password" value={form.old} onChange={e => setForm({ ...form, old: e.target.value })} required /></label>
      <label>New Password <input id="pw-new" type="password" value={form.new} onChange={e => setForm({ ...form, new: e.target.value })} required /></label>
      <label>Confirm New Password <input id="pw-confirm" type="password" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} required /></label>
      <button id="pw-save-btn" type="submit">Update Password</button>
    </form>
  )
}
