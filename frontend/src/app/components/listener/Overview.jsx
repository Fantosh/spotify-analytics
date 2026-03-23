import { useState, useEffect } from 'react'
import { getListenerOverview } from '../../../api.js'
import { PageHeader, MetricCard, MetricsGrid, SectionTitle, ErrorMessage, TimeRangeSelector, ProgressBar } from '../Shared.jsx'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import s from './Overview.module.css'

export default function Overview() {
  const [timeRange, setTimeRange] = useState('medium_term')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    setError(null)
    getListenerOverview(timeRange)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [timeRange])

  if (loading) return (
    <div>
      <PageHeader title="Overview" subtitle="Your listening stats at a glance">
        <TimeRangeSelector value={timeRange} onChange={setTimeRange} />
      </PageHeader>
      <MetricsGrid>
        {[...Array(4)].map((_,i) => (
          <div key={i} className="card">
            <div className="skeleton" style={{height:12,width:'60%',marginBottom:10}} />
            <div className="skeleton" style={{height:32,width:'80%'}} />
          </div>
        ))}
      </MetricsGrid>
    </div>
  )

  if (error) return (
    <div>
      <PageHeader title="Overview" />
      <ErrorMessage message={error} />
    </div>
  )

  const m = data.metrics
  const genreMax = data.genres?.[0]?.percentage || 100

  return (
    <div>
      <PageHeader title="Overview" subtitle="Your listening stats at a glance">
        <TimeRangeSelector value={timeRange} onChange={setTimeRange} />
      </PageHeader>

      <MetricsGrid>
        <MetricCard icon="⏱" label="Listening Hours" value={m.listening_hours?.toFixed(1) + 'h'} trend={m.listening_hours_vs_avg} sub="vs global avg" />
        <MetricCard icon="★" label="Top Artist" value={m.top_artist} sub={m.top_artist_plays ? `${m.top_artist_plays} plays` : null} />
        <MetricCard icon="♪" label="Top Track" value={m.top_track} />
        <MetricCard icon="◉" label="Unique Artists" value={m.unique_artists} trend={m.unique_artists_vs_avg} sub="vs global avg" />
      </MetricsGrid>

      <div className={s.charts}>
        {/* Listening History Chart */}
        {data.history?.length > 0 && (
          <div className={s.chartCard}>
            <SectionTitle>Listening History</SectionTitle>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={data.history} margin={{top:0,right:0,left:-28,bottom:0}}>
                <defs>
                  <linearGradient id="greenGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1db954" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#1db954" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month_year" tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false} />
                <YAxis tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{background:'var(--surface2)',border:'1px solid var(--border2)',borderRadius:8,color:'var(--text)',fontSize:12}}
                  labelStyle={{color:'var(--text-dim)'}}
                />
                <Area type="monotone" dataKey="hours" stroke="#1db954" strokeWidth={2} fill="url(#greenGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Genre Distribution */}
        {data.genres?.length > 0 && (
          <div className={s.chartCard}>
            <SectionTitle>Genre Mix</SectionTitle>
            <div className={s.genres}>
              {data.genres.map((g, i) => (
                <div key={g.genre} className={s.genreRow}>
                  <span className={s.genreRank}>{i + 1}</span>
                  <span className={s.genreName}>{g.genre}</span>
                  <div className={s.genreBar}>
                    <ProgressBar value={g.percentage} max={genreMax} color={i === 0 ? 'var(--green)' : 'var(--accent)'} />
                  </div>
                  <span className={s.genrePct}>{g.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Top Tracks mini list */}
      {data.top_tracks?.length > 0 && (
        <div>
          <SectionTitle>Top Tracks This Period</SectionTitle>
          <div className={s.trackList}>
            {data.top_tracks.slice(0, 5).map((t, i) => (
              <div key={t.spotify_track_id} className={s.trackRow}>
                <span className={s.trackRank}>{i + 1}</span>
                {t.album_image_url && <img src={t.album_image_url} alt="" className={s.trackImg} />}
                <div className={s.trackInfo}>
                  <span className={s.trackName}>{t.track_name}</span>
                  <span className={s.trackArtist}>{t.artist_name}</span>
                </div>
                {t.popularity != null && (
                  <span className={s.trackPop}>
                    {t.popularity >= 70 ? <span className="tag tag-green">Popular</span> : null}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
