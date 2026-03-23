import { useState, useEffect } from 'react'
import { getGrowthAnalytics } from '../../../api.js'
import { PageHeader, SectionTitle, ErrorMessage } from '../Shared.jsx'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import s from './Creator.module.css'

const TIP = { background:'var(--surface2)', border:'1px solid var(--border2)', borderRadius:8, color:'var(--text)', fontSize:12 }

export default function GrowthAnalytics() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    getGrowthAnalytics()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div>
      <PageHeader title="Growth Analytics"/>
      <div style={{display:'flex',flexDirection:'column',gap:14,marginTop:16}}>
        {[1,2].map(i=><div key={i} className="card"><div className="skeleton" style={{height:180}}/></div>)}
      </div>
    </div>
  )
  if (error) return <div><PageHeader title="Growth Analytics"/><ErrorMessage message={error}/></div>

  // API: { monthly:[{month_year,streams,saves,playlist_adds}], growth:[{month,streams,mom_pct}] }
  const monthly = data?.monthly || []
  const growth  = data?.growth  || []

  const totalStreams = monthly.reduce((s,r) => s + (parseInt(r.streams)||0), 0)
  const lastMonth   = monthly[monthly.length - 1]
  const latestMoM   = growth[growth.length - 1]

  return (
    <div>
      <PageHeader title="Growth Analytics" subtitle="Stream and save growth over time" />

      {monthly.length > 0 && (
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:14,marginBottom:24}}>
          <div className="card">
            <span style={{fontSize:11,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.06em'}}>Total Streams</span>
            <span style={{fontFamily:'var(--font-display)',fontSize:28,fontWeight:700,letterSpacing:'-0.03em'}}>{totalStreams.toLocaleString()}</span>
          </div>
          {lastMonth && (
            <div className="card">
              <span style={{fontSize:11,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.06em'}}>Latest Month</span>
              <span style={{fontFamily:'var(--font-display)',fontSize:28,fontWeight:700,letterSpacing:'-0.03em'}}>{parseInt(lastMonth.streams||0).toLocaleString()}</span>
              <span style={{fontSize:12,color:'var(--text-muted)'}}>{lastMonth.month_year}</span>
            </div>
          )}
          {latestMoM && (
            <div className="card">
              <span style={{fontSize:11,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.06em'}}>MoM Growth</span>
              <span style={{fontFamily:'var(--font-display)',fontSize:28,fontWeight:700,letterSpacing:'-0.03em',color:latestMoM.mom_pct>=0?'var(--green)':'var(--red)'}}>
                {latestMoM.mom_pct >= 0 ? '+' : ''}{latestMoM.mom_pct}%
              </span>
            </div>
          )}
        </div>
      )}

      {monthly.length > 0 && (
        <div className={s.chartCard}>
          <SectionTitle>Streams Over Time</SectionTitle>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={monthly} margin={{top:0,right:0,left:-28,bottom:0}}>
              <defs>
                <linearGradient id="streamGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#1db954" stopOpacity={0.35}/>
                  <stop offset="95%" stopColor="#1db954" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
              <XAxis dataKey="month_year" tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
              <YAxis tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
              <Tooltip contentStyle={TIP}/>
              <Area type="monotone" dataKey="streams" stroke="#1db954" strokeWidth={2} fill="url(#streamGrad)" dot={false} name="Streams"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {growth.length > 0 && (
        <div className={s.chartCard}>
          <SectionTitle>Month-over-Month Growth (%)</SectionTitle>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={growth} margin={{top:0,right:0,left:-28,bottom:0}}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
              <XAxis dataKey="month" tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
              <YAxis tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
              <Tooltip contentStyle={TIP} formatter={v=>`${v}%`}/>
              <Bar dataKey="mom_pct" radius={[4,4,0,0]} name="Growth %"
                fill="#a855f7"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {!monthly.length && (
        <div className={s.empty}><p>No growth data yet. Growth metrics appear after your first listeners.</p></div>
      )}
    </div>
  )
}
