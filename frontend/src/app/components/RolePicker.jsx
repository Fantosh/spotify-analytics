import { useState } from 'react'
import { setRole, getProfile } from '../../api.js'
import s from './RolePicker.module.css'

export default function RolePicker({ user, onRoleSet }) {
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleContinue() {
    if (!selected) return
    setError(null)
    setLoading(true)
    try {
      await setRole(selected)
      const updated = await getProfile()
      onRoleSet(updated)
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
        <h2 className={s.title}>How do you use Spotify?</h2>
        <p className={s.sub}>We'll personalise your dashboard based on your role.</p>

        <div className={s.roles}>
          {[
            {
              id: 'listener',
              icon: '🎧',
              title: 'Listener',
              desc: 'I listen to music and want insights on my listening habits, top tracks, and taste uniqueness.',
            },
            {
              id: 'creator',
              icon: '🎤',
              title: 'Creator',
              desc: 'I create and upload music on Spotify and want to track streams, audience growth, and performance.',
            },
          ].map(r => (
            <button
              key={r.id}
              className={`${s.role} ${selected === r.id ? s.roleActive : ''}`}
              onClick={() => setSelected(r.id)}
            >
              <span className={s.roleIcon}>{r.icon}</span>
              <span className={s.roleTitle}>{r.title}</span>
              <span className={s.roleDesc}>{r.desc}</span>
              <span className={s.roleCheck}>{selected === r.id ? '✓' : ''}</span>
            </button>
          ))}
        </div>

        {error && <div className={s.error}>{error}</div>}

        <button
          className="btn btn-green"
          onClick={handleContinue}
          disabled={!selected || loading}
          style={{ width: '100%', height: 48, fontSize: 16 }}
        >
          {loading ? <div className="spinner" /> : 'Continue →'}
        </button>
      </div>
    </div>
  )
}
