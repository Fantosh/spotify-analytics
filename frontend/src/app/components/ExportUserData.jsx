import { useState } from 'react'
import { exportUserData, GLOBAL_STATS } from '../../api.js'
import { PageHeader, SectionTitle } from './Shared.jsx'
import s from './ExportUserData.module.css'

const SECTIONS = [
  { id: 'all',     label: 'All Data',    icon: '◈' },
  { id: 'tracks',  label: 'Tracks',      icon: '♪' },
  { id: 'artists', label: 'Artists',     icon: '★' },
  { id: 'genres',  label: 'Genres',      icon: '◉' },
  { id: 'history', label: 'History',     icon: '↗' },
]

export default function ExportUserData() {
  const [format,  setFormat]  = useState('json')
  const [section, setSection] = useState('all')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error,   setError]   = useState(null)

  async function handleExport() {
    setLoading(true)
    setError(null)
    setSuccess(false)
    try {
      const res = await exportUserData(format, section)
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || `Export failed (${res.status})`)
      }
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `spotify-analytics-${section}.${format}`
      a.click()
      URL.revokeObjectURL(url)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <PageHeader title="Export Data" subtitle="Download your Spotify analytics data" />

      {/* Global Benchmarks */}
      <SectionTitle>Global Spotify Benchmarks</SectionTitle>
      <div className={s.benchGrid}>
        {[
          { label: 'Monthly Active Users', value: GLOBAL_STATS.monthly_active_users },
          { label: 'Songs on Platform',    value: GLOBAL_STATS.songs_available },
          { label: 'Artists on Platform',  value: GLOBAL_STATS.artists_on_platform },
          { label: 'Avg Listening hrs/mo', value: `${GLOBAL_STATS.avg_listening_hours}h` },
        ].map(b => (
          <div key={b.label} className={s.benchCard}>
            <span className={s.benchVal}>{b.value}</span>
            <span className={s.benchLabel}>{b.label}</span>
          </div>
        ))}
      </div>

      <div className={s.benchAudio}>
        <p className={s.audioTitle}>Global Audio Feature Averages</p>
        <div className={s.audioGrid}>
          {[
            { l: 'Danceability', v: GLOBAL_STATS.avg_danceability },
            { l: 'Energy',       v: GLOBAL_STATS.avg_energy },
            { l: 'Acousticness', v: GLOBAL_STATS.avg_acousticness },
            { l: 'Valence',      v: GLOBAL_STATS.avg_valence },
          ].map(a => (
            <div key={a.l} className={s.audioItem}>
              <span className={s.audioLabel}>{a.l}</span>
              <div className={s.audioBar}>
                <div className={s.audioFill} style={{width:`${a.v*100}%`}} />
              </div>
              <span className={s.audioVal}>{a.v}</span>
            </div>
          ))}
        </div>
        <p className={s.tempoNote}>Avg Tempo: {GLOBAL_STATS.avg_tempo} BPM</p>
        <p className={s.genreNote}>Top Genres: {GLOBAL_STATS.top_genres.join(' · ')}</p>
      </div>

      {/* Export Controls */}
      <SectionTitle>Download Your Data</SectionTitle>
      <div className={s.exportCard}>
        <div className={s.row}>
          <div className={s.group}>
            <label className={s.groupLabel}>Section</label>
            <div className={s.pills}>
              {SECTIONS.map(sec => (
                <button
                  key={sec.id}
                  className={`${s.pill} ${section === sec.id ? s.pillActive : ''}`}
                  onClick={() => setSection(sec.id)}
                >
                  <span>{sec.icon}</span> {sec.label}
                </button>
              ))}
            </div>
          </div>

          <div className={s.group}>
            <label className={s.groupLabel}>Format</label>
            <div className={s.pills}>
              {[
                { id: 'json', label: 'JSON', hint: 'Full structured' },
                { id: 'csv',  label: 'CSV',  hint: 'Spreadsheet' },
              ].map(f => (
                <button
                  key={f.id}
                  className={`${s.pill} ${format === f.id ? s.pillActive : ''}`}
                  onClick={() => setFormat(f.id)}
                >
                  {f.label}
                  <span className={s.pillHint}>{f.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {error   && <div className={s.error}>⚠ {error}</div>}
        {success && <div className={s.ok}>✓ Download started!</div>}

        <button
          className="btn btn-green"
          onClick={handleExport}
          disabled={loading}
          style={{height:46, fontSize:15, marginTop:4}}
        >
          {loading
            ? <><div className="spinner" style={{width:16,height:16}} /> Preparing…</>
            : <>↓ Download {section === 'all' ? 'All Data' : SECTIONS.find(s=>s.id===section)?.label} as {format.toUpperCase()}</>
          }
        </button>

        <p className={s.hint}>
          Data is exported directly from your account. No data is shared with third parties.
        </p>
      </div>
    </div>
  )
}
