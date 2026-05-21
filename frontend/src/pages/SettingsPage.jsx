import ProfileSettings from '../components/settings/ProfileSettings'
import PasswordSettings from '../components/settings/PasswordSettings'

export default function SettingsPage() {
  return (
    <main id="settings-page" style={{ maxWidth: 600, margin: '3rem auto', padding: '2rem' }}>
      <h1>Settings</h1>
      <ProfileSettings />
      <hr style={{ margin: '2rem 0' }} />
      <PasswordSettings />
    </main>
  )
}
