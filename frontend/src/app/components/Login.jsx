import { useState } from 'react'
import { loginWithEmail, registerWithEmail, getSpotifyLoginUrl } from '../../api.js'
import s from './Login.module.css'

export default function Login({ onLogin, onBack }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      let data
      if (mode === 'login') {
        data = await loginWithEmail(email, password)
      } else {
        data = await registerWithEmail(email, password, name)
      }
      localStorage.setItem('sa_token', data.token)
      localStorage.setItem('sa_user', JSON.stringify(data))
      onLogin(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={s.root}>
      <div className={s.orb} />

      <div className={s.card}>
        <button className={`btn btn-ghost ${s.back}`} onClick={onBack}>
          ← Back
        </button>

        <div className={s.logo}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="11" stroke="#1db954" strokeWidth="1.5"/>
            <path d="M7 9.5c2.8-1 5.2-1 8 0M7 12c2.8-1 5.2-1 8 0M8 14.5c2-0.7 4-0.7 6 0" stroke="#1db954" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>

        <h2 className={s.title}>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
        <p className={s.sub}>Connect your Spotify to get started</p>

        {/* Spotify Login Button */}
        <a href={getSpotifyLoginUrl()} className={s.spotifyBtn}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
          </svg>
          Continue with Spotify
        </a>

        <div className={s.divider}><span>or use email</span></div>

        <form className={s.form} onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className={s.field}>
              <label>Display Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
                required
              />
            </div>
          )}
          <div className={s.field}>
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className={s.field}>
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <div className={s.error}>{error}</div>}

          <button type="submit" className="btn btn-green" disabled={loading} style={{ width: '100%', height: 44 }}>
            {loading ? <div className="spinner" /> : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className={s.toggle}>
          {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null) }}>
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  )
}
