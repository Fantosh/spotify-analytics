import s from './Sidebar.module.css'

const NAV_LISTENER = [
  { id: 'overview',   icon: '◈', label: 'Overview' },
  { id: 'top_tracks', icon: '♪', label: 'Top Tracks' },
  { id: 'top_artists',icon: '★', label: 'Top Artists' },
  { id: 'trends',     icon: '↗', label: 'Trends' },
  { id: 'uniqueness', icon: '◎', label: 'Uniqueness' },
  { id: 'export',     icon: '↓', label: 'Export Data' },
]

const NAV_CREATOR = [
  { id: 'overview',          icon: '◈', label: 'Overview' },
  { id: 'track_performance', icon: '♪', label: 'Track Performance' },
  { id: 'audience',          icon: '◉', label: 'Audience' },
  { id: 'growth',            icon: '↗', label: 'Growth' },
  { id: 'export',            icon: '↓', label: 'Export Data' },
]

export default function Sidebar({ user, activeView, onNav, onLogout }) {
  const navItems = user?.role === 'creator' ? NAV_CREATOR : NAV_LISTENER
  const initials = (user?.display_name || 'U').slice(0, 2).toUpperCase()

  return (
    <aside className={s.sidebar}>
      <div className={s.logo}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="11" stroke="#1db954" strokeWidth="1.5"/>
          <path d="M7 9.5c2.8-1 5.2-1 8 0M7 12c2.8-1 5.2-1 8 0M8 14.5c2-0.7 4-0.7 6 0" stroke="#1db954" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
        <span>Analytics</span>
      </div>

      <div className={s.roleTag}>
        <span className={`tag ${user?.role === 'creator' ? 'tag-purple' : 'tag-green'}`}>
          {user?.role === 'creator' ? 'Creator' : 'Listener'}
        </span>
      </div>

      <nav className={s.nav}>
        {navItems.map(item => (
          <button
            key={item.id}
            className={`${s.navItem} ${activeView === item.id ? s.active : ''}`}
            onClick={() => onNav(item.id)}
          >
            <span className={s.navIcon}>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className={s.bottom}>
        <div className={s.user}>
          {user?.avatar_url
            ? <img src={user.avatar_url} alt="" className={s.avatar} />
            : <div className={s.avatarFallback}>{initials}</div>
          }
          <div className={s.userInfo}>
            <span className={s.userName}>{user?.display_name || 'User'}</span>
            <span className={s.userEmail}>{user?.email || 'Spotify'}</span>
          </div>
        </div>
        <button className={s.logout} onClick={onLogout} title="Sign out">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
          </svg>
        </button>
      </div>
    </aside>
  )
}
