import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export default function Callback({ onLogin }) {
  const [error, setError] = useState(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const token       = params.get('token')
    const displayName = params.get('display_name')
    const avatarUrl   = params.get('avatar_url')
    const err         = params.get('error')

    if (err) {
      setError(decodeURIComponent(err))
      return
    }

    if (!token) {
      setError('No token received. Please try logging in again.')
      return
    }

    localStorage.setItem('sa_token', token)

    // Fetch profile to get the real role from the database
    fetch(`${API_URL}/api/user/profile`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => {
        const user = {
          display_name: data.data?.display_name || displayName,
          avatar_url:   data.data?.avatar_url   || avatarUrl || '',
          role:         data.data?.role          || null,
        }
        localStorage.setItem('sa_user', JSON.stringify(user))
        window.history.replaceState({}, '', '/')
        onLogin(user)
      })
      .catch(() => {
        // Fallback to URL params if profile fetch fails
        const user = { display_name: displayName, avatar_url: avatarUrl || '', role: null }
        localStorage.setItem('sa_user', JSON.stringify(user))
        window.history.replaceState({}, '', '/')
        onLogin(user)
      })
  }, [])

  if (error) {
    return (
      <div style={{
        display:'flex', flexDirection:'column', alignItems:'center',
        justifyContent:'center', height:'100vh', gap:20, padding:32,
      }}>
        <div style={{fontSize:40}}>⚠️</div>
        <h2 style={{fontFamily:'var(--font-display)',fontSize:22,letterSpacing:'-0.02em'}}>
          Login Failed
        </h2>
        <div style={{
          background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)',
          borderRadius:12, padding:'16px 24px', maxWidth:480, width:'100%',
          color:'#fca5a5', fontSize:14, lineHeight:1.6, wordBreak:'break-word',
        }}>
          {error}
        </div>
        <div style={{
          background:'var(--surface)', border:'1px solid var(--border)',
          borderRadius:12, padding:'16px 24px', maxWidth:480, width:'100%',
          fontSize:13, color:'var(--text-dim)', lineHeight:1.7,
        }}>
          <strong style={{color:'var(--text)'}}>Common fixes:</strong><br/>
          • Check the PHP server terminal for the exact error<br/>
          • Make sure <code style={{color:'var(--green)'}}>allow_url_fopen = On</code> in your php.ini<br/>
          • Verify redirect URI in Spotify Dashboard matches exactly:<br/>
          &nbsp;&nbsp;<code style={{color:'var(--green)'}}>http://127.0.0.1:8000/api/auth/spotify_callback</code>
        </div>
        <button
          className="btn btn-green"
          onClick={() => { window.location.href = '/' }}
          style={{marginTop:8}}
        >
          ← Back to Home
        </button>
      </div>
    )
  }

  return (
    <div style={{
      display:'flex', flexDirection:'column', alignItems:'center',
      justifyContent:'center', height:'100vh', gap:16,
    }}>
      <div className="spinner" style={{width:36,height:36}} />
      <p style={{color:'var(--text-dim)'}}>Connecting your Spotify…</p>
    </div>
  )
}
