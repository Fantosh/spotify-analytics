import { useState, useEffect } from 'react'
import { getTopTracks } from '../../../api.js'
import { PageHeader, SectionTitle, ErrorMessage, LoadingSkeleton, TimeRangeSelector, ProgressBar } from '../Shared.jsx'
import s from './TopTracks.module.css'

function AudioBar({ label, value, color }) {
  return (
    <div className={s.audioBar}>
      <span className={s.audioLabel}>{label}</span>
      <div className={s.audioTrack}>
        <div className={s.audioFill} style={{ width: `${value * 100}%`, background: color }} />
      </div>
      <span className={s.audioVal}>{(value * 100).toFixed(0)}</span>
    </div>
  )
}

export default function TopTracks() {
  const [timeRange, setTimeRange] = useState('medium_term')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    setExpanded(null)
    getTopTracks(timeRange)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [timeRange])

  const tracks = data?.tracks || []

  return (
    <div>
      <PageHeader title="Top Tracks" subtitle="Your most-listened tracks with audio features">
        <TimeRangeSelector value={timeRange} onChange={setTimeRange} />
      </PageHeader>

      {error && <ErrorMessage message={error} />}
      {loading && <LoadingSkeleton rows={10} />}

      {!loading && !error && (
        <div className={s.list}>
          {tracks.map((t, i) => (
            <div key={t.spotify_track_id}>
              <div
                className={`${s.row} ${expanded === i ? s.rowActive : ''}`}
                onClick={() => setExpanded(expanded === i ? null : i)}
              >
                <span className={s.rank}>{i + 1}</span>
                {t.album_image_url
                  ? <img src={t.album_image_url} alt="" className={s.img} />
                  : <div className={s.imgPlaceholder}>♪</div>
                }
                <div className={s.info}>
                  <span className={s.name}>{t.track_name}</span>
                  <span className={s.artist}>{t.artist_name} · {t.album_name}</span>
                </div>
                <div className={s.meta}>
                  {t.is_mainstream && <span className="tag tag-green">Popular</span>}
                  {t.duration_ms && (
                    <span className={s.dur}>
                      {Math.floor(t.duration_ms / 60000)}:{String(Math.floor((t.duration_ms % 60000) / 1000)).padStart(2,'0')}
                    </span>
                  )}
                  <span className={s.chevron}>{expanded === i ? '▲' : '▼'}</span>
                </div>
              </div>

              {expanded === i && t.audio_features && Object.keys(t.audio_features).length > 0 && (
                <div className={s.features}>
                  <div className={s.featureGrid}>
                    {[
                      { k: 'danceability',  label: 'Dance',    color: '#1db954' },
                      { k: 'energy',        label: 'Energy',   color: '#a855f7' },
                      { k: 'valence',       label: 'Valence',  color: '#f59e0b' },
                      { k: 'acousticness',  label: 'Acoustic', color: '#38bdf8' },
                      { k: 'instrumentalness', label: 'Instrumental', color: '#f472b6' },
                      { k: 'liveness',      label: 'Live',     color: '#fb923c' },
                    ].map(f => t.audio_features[f.k] != null && (
                      <AudioBar key={f.k} label={f.label} value={t.audio_features[f.k]} color={f.color} />
                    ))}
                  </div>
                  {t.audio_features.tempo && (
                    <span className={s.tempo}>⏱ {Math.round(t.audio_features.tempo)} BPM</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
