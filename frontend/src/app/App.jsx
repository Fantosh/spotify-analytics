import { useState, useEffect } from 'react'
import { getProfile, logout } from '../api.js'
import Landing from './components/Landing.jsx'
import Login from './components/Login.jsx'
import RolePicker from './components/RolePicker.jsx'
import Dashboard from './components/Dashboard.jsx'
import Callback from './components/Callback.jsx'

export default function App() {
  const [screen, setScreen] = useState('loading')
  const [user, setUser] = useState(null)

  useEffect(() => {
    const path = window.location.pathname
    if (path === '/callback') { setScreen('callback'); return }

    const token = localStorage.getItem('sa_token')
    if (!token) { setScreen('landing'); return }

    getProfile()
      .then(u => {
        setUser(u)
        setScreen(u.role ? 'dashboard' : 'role')
      })
      .catch(() => {
        localStorage.removeItem('sa_token')
        localStorage.removeItem('sa_user')
        setScreen('landing')
      })
  }, [])

  function handleLogin(userData) {
    setUser(userData)
    setScreen(userData.role ? 'dashboard' : 'role')
  }

  function handleRoleSet(updatedUser) {
    setUser(updatedUser)
    setScreen('dashboard')
  }

  async function handleLogout() {
    await logout()
    setUser(null)
    setScreen('landing')
  }

  if (screen === 'loading') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    )
  }

  if (screen === 'callback') {
    return <Callback onLogin={handleLogin} />
  }

  if (screen === 'landing') {
    return <Landing onGetStarted={() => setScreen('login')} />
  }

  if (screen === 'login') {
    return <Login onLogin={handleLogin} onBack={() => setScreen('landing')} />
  }

  if (screen === 'role') {
    return <RolePicker user={user} onRoleSet={handleRoleSet} />
  }

  return <Dashboard user={user} onLogout={handleLogout} onUserUpdate={setUser} />
}
