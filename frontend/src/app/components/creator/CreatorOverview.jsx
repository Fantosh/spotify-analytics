import { useState, useEffect } from 'react'
import { getCreatorOverview } from '../../../api.js'
import { PageHeader, MetricCard, MetricsGrid, SectionTitle, ErrorMessage } from '../Shared.jsx'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import s from './Creator.module.css'

const TIP = { background:'var(--surface2)', border:'1px solid var(--border2)', borderRadius:8, color:'var(--text)', fontSize:12 }

export default function CreatorOverview() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    getCreatorOverview()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div>
      <PageHeader title="Creator Overview" />
      <MetricsGrid>
        {[...Array(4)].map((_,i)=>(
          <div key={i} className="card">
            <div className="skeleton" style={{height:12,width:'60%',marginBottom:10}} />
            <div className="skeleton" style={{height:32,width:'80%'}} />
          </div>
        ))}
      </MetricsGrid>
    </div>
  )

  if (error) return <div><PageHeader title="Creator Overview" /><ErrorMessage message={error} /></div>

  // API: { metrics:{total_streams,total_saves,total_playlist_adds,track_count,total_listeners}, monthly:[{month_year,streams,saves}] }
  const m       = data?.metrics || {}
  const monthly = data?.monthly  || []

  return (
    <div>
      <PageHeader title="Creator Overview" subtitle="Your music performance at a glance" />

      <MetricsGrid>
        <MetricCard icon="▶" label="Total Streams"     value={parseInt(m.total_streams  ||0).toLocaleString()} />
        <MetricCard icon="♡" label="Total Saves"       value={parseInt(m.total_saves    ||0).toLocaleString()} />
        <MetricCard icon="+" label="Playlist Adds"     value={parseInt(m.total_playlist_adds||0).toLocaleString()} />
        <MetricCard icon="◉" label="Total Listeners"   value={parseInt(m.total_listeners||0).toLocaleString()} />
      </MetricsGrid>

      {monthly.length > 0 ? (
        <div className={s.chartCard}>
          <SectionTitle>Monthly Streams &amp; Saves</SectionTitle>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthly} margin={{top:0,right:0,left:-28,bottom:0}}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
              <XAxis dataKey="month_year" tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
              <YAxis tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
              <Tooltip contentStyle={TIP}/>
              <Bar dataKey="streams" fill="#1db954" radius={[4,4,0,0]} name="Streams"/>
              <Bar dataKey="saves"   fill="#a855f7" radius={[4,4,0,0]} name="Saves"/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className={s.empty}>
          <p>No stream data yet.</p>
          <p style={{fontSize:13,color:'var(--text-muted)',marginTop:8}}>
            Stream data appears after listeners play your tracks on Spotify.
          </p>
        </div>
      )}
    </div>
  )
}
