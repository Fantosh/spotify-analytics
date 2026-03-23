import s from './Landing.module.css'

export default function Landing({ onGetStarted }) {
  return (
    <div className={s.root}>
      {/* Ambient background */}
      <div className={s.orb1} />
      <div className={s.orb2} />
      <div className={s.grid} />

      <nav className={s.nav}>
        <div className={s.logo}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="11" stroke="#1db954" strokeWidth="1.5"/>
            <path d="M7 9.5c2.8-1 5.2-1 8 0M7 12c2.8-1 5.2-1 8 0M8 14.5c2-0.7 4-0.7 6 0" stroke="#1db954" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span>Spotify Analytics</span>
        </div>
      </nav>

      <main className={s.hero}>
        <div className={s.badge}>
          <span className="tag tag-green">Live Spotify Data</span>
        </div>

        <h1 className={s.title}>
          Understand your<br />
          <em>music taste</em>
        </h1>

        <p className={s.sub}>
          Deep analytics on your listening habits, top tracks, artists,<br />
          and how your taste compares to 678M+ Spotify listeners.
        </p>

        <div className={s.actions}>
          <button className="btn btn-green" onClick={onGetStarted} style={{ fontSize: 16, padding: '14px 32px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
            </svg>
            Get Started Free
          </button>
        </div>

        <div className={s.stats}>
          {[
            { n: '678M+', l: 'Monthly Users' },
            { n: '100M+', l: 'Songs Tracked' },
            { n: '42hrs', l: 'Avg Monthly' },
          ].map(s2 => (
            <div key={s2.l} className={s.stat}>
              <span className={s.statNum}>{s2.n}</span>
              <span className={s.statLabel}>{s2.l}</span>
            </div>
          ))}
        </div>
      </main>

      <div className={s.features}>
        {[
          { icon: '🎵', title: 'Top Tracks & Artists', desc: 'See exactly what you\'ve been listening to across short, medium & long time ranges.' },
          { icon: '📊', title: 'Taste Analysis', desc: 'Audio features radar — danceability, energy, valence — visualised beautifully.' },
          { icon: '🧬', title: 'Uniqueness Score', desc: 'Discover how different your taste is compared to the global Spotify average.' },
          { icon: '📤', title: 'Data Export', desc: 'Export your full listening data as JSON or CSV for further analysis.' },
        ].map(f => (
          <div key={f.title} className={s.featureCard}>
            <span className={s.featureIcon}>{f.icon}</span>
            <h3 className={s.featureTitle}>{f.title}</h3>
            <p className={s.featureDesc}>{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
