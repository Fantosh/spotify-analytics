import { useState, useEffect } from 'react'
import { getUniquenessScore, GLOBAL_STATS } from '../../api.js'
import { PageHeader, SectionTitle, ErrorMessage } from './Shared.jsx'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, Tooltip, ResponsiveContainer } from 'recharts'
import s from './UniquenessView.module.css'

function ScoreRing({ score }) {
  const radius = 70
  const circ   = 2 * Math.PI * radius
  const fill   = ((score || 0) / 100) * circ
  const color  = score >= 75 ? '#a855f7' : score >= 50 ? '#1db954' : '#f59e0b'
  return (
    <div className={s.ring}>
      <svg width="180" height="180" viewBox="0 0 180 180">
        <circle cx="90" cy="90" r={radius} fill="none" stroke="var(--surface3)" strokeWidth="10"/>
        <circle cx="90" cy="90" r={radius} fill="none"
          stroke={color} strokeWidth="10"
          strokeDasharray={`${fill} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 90 90)"
          style={{transition:'stroke-dasharray 1s ease'}}
        />
      </svg>
      <div className={s.ringInner}>
        <span className={s.ringScore} style={{color}}>{score?.toFixed(0) ?? '—'}</span>
        <span className={s.ringLabel}>/ 100</span>
      </div>
    </div>
  )
}

export default function UniquenessView() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    getUniquenessScore()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div>
      <PageHeader title="Taste Uniqueness" subtitle="How different is your music taste from the global average?" />
      <div style={{display:'flex',gap:24,flexWrap:'wrap',marginTop:16}}>
        <div className="skeleton" style={{width:180,height:180,borderRadius:'50%',flexShrink:0}} />
        <div style={{flex:1,display:'flex',flexDirection:'column',gap:12}}>
          {[...Array(6)].map((_,i)=><div key={i} className="skeleton" style={{height:14}} />)}
        </div>
      </div>
    </div>
  )

  if (error) return (
    <div>
      <PageHeader title="Taste Uniqueness" />
      <ErrorMessage message={error} />
    </div>
  )

  // API returns: { overall_score, percentile, radar_data:[{subject,value,global}], taste_groups }
  const overall    = data?.overall_score
  const percentile = data?.percentile
  const radarRaw   = data?.radar_data || []

  // Build dim bars from radar_data
  const dims = radarRaw.map(r => ({
    label: r.subject,
    score: r.value,
    global: r.global,
  }))

  // Build radar chart data (You vs Global)
  const radarData = radarRaw.map(r => ({
    name:   r.subject,
    You:    r.value   || 0,
    Global: r.global  || 50,
  }))

  const label = overall >= 80 ? 'Ultra Unique' : overall >= 60 ? 'Very Unique' : overall >= 40 ? 'Somewhat Unique' : 'Mainstream'

  return (
    <div>
      <PageHeader title="Taste Uniqueness" subtitle="How different is your music taste from the global average?" />

      <div className={s.top}>
        <div className={s.ringWrap}>
          <ScoreRing score={overall} />
          <div className={s.ringMeta}>
            <span className={`tag ${overall >= 60 ? 'tag-purple' : 'tag-green'}`}>{label}</span>
            {percentile != null && (
              <p className={s.percentileTxt}>
                More unique than <strong>{percentile?.toFixed(0)}%</strong> of listeners
              </p>
            )}
          </div>
        </div>

        {radarData.length > 0 && (
          <div className={s.radar}>
            <SectionTitle>You vs Global Average</SectionTitle>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData} margin={{top:10,right:30,left:30,bottom:10}}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="name" tick={{fill:'var(--text-muted)',fontSize:12}} />
                <Tooltip
                  contentStyle={{background:'var(--surface2)',border:'1px solid var(--border2)',borderRadius:8,fontSize:12}}
                />
                <Radar name="Global" dataKey="Global" stroke="var(--border2)" fill="var(--border2)" fillOpacity={0.3} dot={false}/>
                <Radar name="You"    dataKey="You"    stroke="#a855f7"         fill="#a855f7"         fillOpacity={0.25} dot={false}/>
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {dims.length > 0 && (
        <div className={s.dims}>
          {dims.map(d => {
            const barColor = d.score >= 70 ? '#a855f7' : d.score >= 40 ? '#1db954' : '#f59e0b'
            return (
              <div key={d.label} className={s.dimRow}>
                <span className={s.dimName}>{d.label}</span>
                <div className={s.dimBar}>
                  <div className={s.dimFill} style={{width:`${d.score}%`, background:barColor}} />
                  {d.global && (
                    <div className={s.dimGlobal} style={{left:`${d.global}%`}} title={`Global avg: ${d.global}`} />
                  )}
                </div>
                <span className={s.dimScore}>{d.score?.toFixed(0)}</span>
              </div>
            )
          })}
        </div>
      )}

      {data?.taste_groups?.length > 0 && (
        <div style={{marginTop:24}}>
          <SectionTitle>Your Taste Clusters</SectionTitle>
          <div style={{display:'flex',flexWrap:'wrap',gap:10}}>
            {data.taste_groups.map(tg => (
              <div key={tg.name} className="card" style={{display:'flex',flexDirection:'column',gap:6,minWidth:160}}>
                <span style={{fontSize:14,fontWeight:600}}>{tg.name}</span>
                <span className="tag tag-purple" style={{alignSelf:'flex-start'}}>{tg.match}% match</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={s.note} style={{marginTop:20}}>
        <p>Score compares your audio feature profile against global Spotify averages — danceability {GLOBAL_STATS.avg_danceability}, energy {GLOBAL_STATS.avg_energy}, acousticness {GLOBAL_STATS.avg_acousticness}, valence {GLOBAL_STATS.avg_valence}. Higher score = more unique taste.</p>
      </div>
    </div>
  )
}
