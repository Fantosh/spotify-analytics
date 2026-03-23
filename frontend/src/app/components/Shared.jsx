import s from './Shared.module.css'
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className={s.header}>
      <div>
        <h1 className={s.title}>{title}</h1>
        {subtitle && <p className={s.sub}>{subtitle}</p>}
      </div>
      {children && <div className={s.headerRight}>{children}</div>}
    </div>
  )
}
export function MetricCard({ label, value, sub, trend, icon }) {
  const isPos = trend && !String(trend).startsWith('-')
  return (
    <div className={s.metric}>
      {icon && <span className={s.metricIcon}>{icon}</span>}
      <span className={s.metricLabel}>{label}</span>
      <span className={s.metricValue}>{value ?? '—'}</span>
      {(sub || trend !== undefined) && (
        <div className={s.metricMeta}>
          {trend !== undefined && trend !== 0 && (
            <span className={`${s.trend} ${isPos ? s.pos : s.neg}`}>
              {isPos ? '↑' : '↓'} {Math.abs(trend)}%
            </span>
          )}
          {sub && <span className={s.metricSub}>{sub}</span>}
        </div>
      )}
    </div>
  )
}
export function MetricsGrid({ children }) {
  return <div className={s.metricsGrid}>{children}</div>
}
export function SectionTitle({ children }) {
  return <h2 className={s.sectionTitle}>{children}</h2>
}
export function ErrorMessage({ message }) {
  return (
    <div className={s.error}>
      <span>⚠</span>
      <span>{message || 'Something went wrong. Check your connection and try again.'}</span>
    </div>
  )
}
export function LoadingSkeleton({ rows = 5 }) {
  return (
    <div className={s.skeletons}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={s.skeletonRow}>
          <div className="skeleton" style={{ width: 40, height: 40, borderRadius: 6, flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="skeleton" style={{ height: 14, width: `${60 + Math.random() * 30}%` }} />
            <div className="skeleton" style={{ height: 11, width: `${30 + Math.random() * 20}%` }} />
          </div>
          <div className="skeleton" style={{ width: 50, height: 12 }} />
        </div>
      ))}
    </div>
  )
}
export function TimeRangeSelector({ value, onChange }) {
  const options = [
    { v: 'short_term',  l: '4 Weeks' },
    { v: 'medium_term', l: '6 Months' },
    { v: 'long_term',   l: 'All Time' },
  ]
  return (
    <div className={s.timeRange}>
      {options.map(o => (
        <button
          key={o.v}
          className={`${s.timeBtn} ${value === o.v ? s.timeBtnActive : ''}`}
          onClick={() => onChange(o.v)}
        >
          {o.l}
        </button>
      ))}
    </div>
  )
}
export function ProgressBar({ value, max = 100, color = 'var(--green)' }) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div className={s.progressTrack}>
      <div className={s.progressFill} style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}
