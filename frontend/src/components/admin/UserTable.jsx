import { useEffect, useState } from 'react'
import { api } from '../../utils/api'
import { formatDate, formatBytes } from '../../utils/helpers'

export default function UserTable() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchUsers = () => {
    setLoading(true)
    api.adminListUsers().then(setUsers).finally(() => setLoading(false))
  }

  useEffect(() => { fetchUsers() }, [])

  const toggleActive = async (user) => {
    await api.adminUpdateUser(user.id, { is_active: !user.is_active })
    fetchUsers()
  }

  const deleteUser = async (id) => {
    if (!confirm('Delete this user?')) return
    await api.adminDeleteUser(id)
    fetchUsers()
  }

  if (loading) return <p>Loading users…</p>

  return (
    <table id="admin-user-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          {['Name', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map(h => (
            <th key={h} style={{ textAlign: 'left', padding: '0.5rem', borderBottom: '2px solid #e2e8f0' }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {users.map(u => (
          <tr key={u.id}>
            <td style={{ padding: '0.5rem' }}>{u.full_name || '—'}</td>
            <td style={{ padding: '0.5rem' }}>{u.email}</td>
            <td style={{ padding: '0.5rem' }}>{u.role}</td>
            <td style={{ padding: '0.5rem' }}>{u.is_active ? '✅ Active' : '❌ Inactive'}</td>
            <td style={{ padding: '0.5rem' }}>{formatDate(u.created_at)}</td>
            <td style={{ padding: '0.5rem', display: 'flex', gap: '0.5rem' }}>
              <button id={`toggle-${u.id}`} onClick={() => toggleActive(u)}>
                {u.is_active ? 'Deactivate' : 'Activate'}
              </button>
              <button id={`delete-user-${u.id}`} onClick={() => deleteUser(u.id)} style={{ color: 'red' }}>
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
