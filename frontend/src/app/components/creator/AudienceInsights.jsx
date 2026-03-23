import { useState, useEffect } from 'react'
import { getAudienceInsights } from '../../../api.js'
import { PageHeader, SectionTitle, ErrorMessage, LoadingSkeleton } from '../Shared.jsx'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import s from './Creator.module.css'

const TIP    = { background:'var(--surface2)', border:'1px solid var(--border2)', borderRadius:8, color:'var(--text)', fontSize:12 }
const COLORS = ['#1db954','#a855f7','#f59e0b','#38bdf8','#f472b6','#fb923c']

export default function AudienceInsights() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    getAudienceInsights()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div><PageHeader title="Audience"/><LoadingSkeleton rows={5}/></div>
  if (error)   return <div><PageHeader title="Audience"/><ErrorMessage message={error}/></div>

  // API: { countries:[{country_code,country_name,listener_count,...}], gender:{male,female,other}, age:{'18-24',...}, total_listeners }
  const countries = data?.countries || []
  const gender    = data?.gender    || {}
  const age       = data?.age       || {}

  const genderData = [
    { name: 'Male',   value: Math.round(gender.male   || 0) },
    { name: 'Female', value: Math.round(gender.female || 0) },
    { name: 'Other',  value: Math.round(gender.other  || 0) },
  ].filter(d => d.value > 0)

  const ageData = [
    { name: '18–24', value: Math.round(age['18-24'] || 0) },
    { name: '25–34', value: Math.round(age['25-34'] || 0) },
    { name: '35–44', value: Math.round(age['35-44'] || 0) },
    { name: '45+',   value: Math.round(age['45+']   || 0) },
  ].filter(d => d.value > 0)

  return (
    <div>
      <PageHeader title="Audience Insights" subtitle="Who's listening to your music" />

      {(genderData.length > 0 || ageData.length > 0) && (
        <div className={s.demoGrid}>
          {genderData.length > 0 && (
            <div className={s.chartCard}>
              <SectionTitle>Gender Split</SectionTitle>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={genderData} dataKey="value" cx="50%" cy="50%" outerRadius={75} innerRadius={40} paddingAngle={3}>
                    {genderData.map((_,i) => <Cell key={i} fill={COLORS[i]}/>)}
                  </Pie>
                  <Tooltip contentStyle={TIP} formatter={v=>`${v.toFixed(1)}%`}/>
                </PieChart>
              </ResponsiveContainer>
              <div className={s.legend}>
                {genderData.map((d,i) => (
                  <div key={d.name} className={s.legendItem}>
                    <span className={s.legendDot} style={{background:COLORS[i]}}/>
                    <span>{d.name}</span>
                    <span className={s.legendVal}>{d.value.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {ageData.length > 0 && (
            <div className={s.chartCard}>
              <SectionTitle>Age Groups</SectionTitle>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={ageData} margin={{top:0,right:0,left:-28,bottom:0}}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
                  <XAxis dataKey="name" tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
                  <YAxis tick={{fill:'var(--text-muted)',fontSize:11}} tickLine={false} axisLine={false}/>
                  <Tooltip contentStyle={TIP} formatter={v=>`${v.toFixed(1)}%`}/>
                  <Bar dataKey="value" fill="#1db954" radius={[4,4,0,0]} name="Listeners"/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {countries.length > 0 && (
        <div>
          <SectionTitle>Top Countries</SectionTitle>
          <div className={s.countryList}>
            {countries.slice(0,10).map((c,i) => (
              <div key={c.country_code || i} className={s.countryRow}>
                <span className={s.countryRank}>{i+1}</span>
                <span className={s.countryName}>{c.country_name || c.country_code}</span>
                <div className={s.countryBar}>
                  <div
                    className={s.countryFill}
                    style={{width:`${((c.listener_count|0) / Math.max(countries[0]?.listener_count||1, 1))*100}%`}}
                  />
                </div>
                <span className={s.countryCount}>{(c.listener_count||0).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!countries.length && !genderData.length && (
        <div className={s.empty}>
          <p>No audience data yet. Keep releasing music to build your listener base.</p>
        </div>
      )}
    </div>
  )
}
