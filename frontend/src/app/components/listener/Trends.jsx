import { useState, useEffect } from 'react'
import { getTrends } from '../../../api.js'
import { PageHeader, SectionTitle, ErrorMessage } from '../Shared.jsx'
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import s from './Trends.module.css'

const TIP_STYLE = {
  background: 'var(--surface2)',
  border: '1px solid var(--border2)',
  borderRadius: 8,
  color: 'var(--text)',
  fontSize: 12,
}

export default function Trends() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    getTrends()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div>
      <PageHeader title="Trends" subtitle="How your listening has changed over time" />
      <div className={s.skeletons}>
        {[1,2].map(i => (
          <div key={i} className={s.chartCard}>
            <div className="skeleton" style={{height:14,width:'30%',marginBottom:16}} />
            <div className="skeleton" style={{height:180,width:'100%'}} />
          </div>
        ))}
      </div>
    </div>
  )

  if (error) return (
    <div>
      <PageHeader title="Trends" />
      <ErrorMessage message={error} />
    </div>
  )

  // API returns: { history:[{month_year,hours,track_count,artist_count}], genres, baseline }
  const history  = data?.history  || []
  const baseline = data?.baseline || {}

  // Compute summary from history
  const totalHours  = history.reduce((s, r) => s + (parseFloat(r.hours) || 0), 0)
  const totalTracks = history.reduce((s, r) => s + (r.track_count || 0), 0)
  const avgPerMonth = history.length ? totalHours / history.length : 0
  const peakRow     = history.reduce((best, r) => (parseFloat(r.hours)||0) > (parseFloat(best?.hours)||0) ? r : best, null)

  return (
    <div>
      <PageHeader title="Trends" subtitle="How your listening has changed over time" />

      {history.length > 0 && (
        <div className={s.summaryGrid}>
          {[
            { icon:'⏱', label:'Total Hours',   value: `${totalHours.toFixed(1)}h` },
            { icon:'◎', label:'Avg / Month',    value: `${avgPerMonth.toFixed(1)}h` },
            { icon:'♪', label:'Tracks Logged',  value: totalTracks },
            { icon:'📈', label:'Peak Month',    value: peakRow?.month_year ?? '—', sub: peakRow ? `${parseFloat(peakRow.hours).toFixed(1)}h` : null },
          ].map(m => (
            <div key={m.label} className="card">
              <span style={{fontSize:18}}>{m.icon}</span>
              <span style={{fontSize:11,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.06em',marginTop:6}}>{m.label}</span>
              <span style={{fontFamily:'var(--font-display)',fontSize:26,fontWeight:700,letterSpacing:'-0.03em',lineHeight:1}}>{m.value}</span>
              {m.sub && <span style={{fontSize:12,color:'var(--text-muted)'}}>{m.sub}</span>}
            </div>
          ))}
        </div>
      )}

      <div className={s.grid}>
        {history.length > 0 && (
          <div className={s.chartCard}>
            <SectionTitle>Hours Listened per Month</SectionTitle>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={history} margin={{top:0,right:0,left:-28,bottom:0}}>
                <defs>
                  <linearGradient id="hoursGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#1db954" stopOpacity={0.35}/>
                    <stop offset="95%" stopColor="#1db954" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
                <XAxis dataKey="month_year" tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
                <YAxis tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
                <Tooltip contentStyle={TIP_STYLE} labelStyle={{color:'var(--text-dim)'}}/>
                <Area type="monotone" dataKey="hours" stroke="#1db954" strokeWidth={2} fill="url(#hoursGrad)" dot={false}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {history.length > 0 && (
          <div className={s.chartCard}>
            <SectionTitle>Tracks per Month</SectionTitle>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={history} margin={{top:0,right:0,left:-28,bottom:0}}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
                <XAxis dataKey="month_year" tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
                <YAxis tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
                <Tooltip contentStyle={TIP_STYLE} labelStyle={{color:'var(--text-dim)'}}/>
                <Bar dataKey="track_count" fill="#a855f7" radius={[4,4,0,0]} name="Tracks"/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className={s.chartCard}>
          <SectionTitle>Monthly Breakdown</SectionTitle>
          <div className={s.table}>
            <div className={s.tableHead}>
              <span>Month</span><span>Hours</span><span>Tracks</span><span>Artists</span>
            </div>
            {[...history].reverse().map(row => (
              <div key={row.month_year} className={s.tableRow}>
                <span>{row.month_year}</span>
                <span>{parseFloat(row.hours)?.toFixed(1)}h</span>
                <span>{row.track_count  ?? '—'}</span>
                <span>{row.artist_count ?? '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!history.length && (
        <div className={s.empty}>
          <p>No listening history data yet.</p>
          <p style={{fontSize:13,color:'var(--text-muted)',marginTop:8}}>
            History builds up as you listen on Spotify. Check back after a few listening sessions.
          </p>
        </div>
      )}
    </div>
  )
}
