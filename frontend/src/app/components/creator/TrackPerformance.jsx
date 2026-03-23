import { useState, useEffect } from 'react'
import { getTrackPerformance } from '../../../api.js'
import { PageHeader, SectionTitle, ErrorMessage, LoadingSkeleton } from '../Shared.jsx'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import s from './Creator.module.css'

const TIP = { background:'var(--surface2)', border:'1px solid var(--border2)', borderRadius:8, color:'var(--text)', fontSize:12 }

export default function TrackPerformance() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    getTrackPerformance()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div><PageHeader title="Track Performance"/><LoadingSkeleton rows={6}/></div>
  if (error)   return <div><PageHeader title="Track Performance"/><ErrorMessage message={error}/></div>

  const tracks = data?.tracks || []
  const chartData = tracks.slice(0, 8).map(t => ({
    name: t.track_name?.length > 14 ? t.track_name.slice(0,14)+'…' : t.track_name,
    streams: t.total_streams || 0,
    saves:   t.total_saves   || 0,
  }))

  return (
    <div>
      <PageHeader title="Track Performance" subtitle="Streams, saves and playlist adds per track" />

      {chartData.length > 0 && (
        <div className={s.chartCard}>
          <SectionTitle>Top Tracks — Streams vs Saves</SectionTitle>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{top:0,right:0,left:-28,bottom:0}}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
              <XAxis dataKey="name" tick={{fill:'var(--text-muted)',fontSize:10}} tickLine={false} axisLine={false}/>
              <YAxis tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
              <Tooltip contentStyle={TIP}/>
              <Bar dataKey="streams" fill="#1db954" radius={[4,4,0,0]} name="Streams"/>
              <Bar dataKey="saves"   fill="#a855f7" radius={[4,4,0,0]} name="Saves"/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {tracks.length > 0 && (
        <div>
          <SectionTitle>All Tracks</SectionTitle>
          <div className={s.table}>
            <div className={s.tableHead}>
              <span>Track</span><span>Streams</span><span>Saves</span><span>Playlist Adds</span>
            </div>
            {tracks.map((t,i) => (
              <div key={t.spotify_track_id||i} className={s.tableRow}>
                <span className={s.rowName}>{t.track_name}</span>
                <span>{t.total_streams?.toLocaleString() ?? '—'}</span>
                <span>{t.total_saves?.toLocaleString()   ?? '—'}</span>
                <span>{t.playlist_adds?.toLocaleString() ?? '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!tracks.length && (
        <div className={s.empty}>
          <p>No track performance data yet. Upload tracks and build an audience first.</p>
        </div>
      )}
    </div>
  )
}
