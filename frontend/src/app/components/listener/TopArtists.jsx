import { useState, useEffect } from 'react'
import { getTopArtists } from '../../../api.js'
import { PageHeader, ErrorMessage, LoadingSkeleton, TimeRangeSelector } from '../Shared.jsx'
import s from './TopArtists.module.css'
export default function TopArtists() {
  const [timeRange, setTimeRange] = useState('medium_term')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  useEffect(() => {
    setLoading(true)
    setError(null)
    getTopArtists(timeRange)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [timeRange])
  const artists = data?.artists || []
  const getGenres = (genres) => {
    if (!genres) return []
    if (Array.isArray(genres)) return genres
    if (typeof genres === 'string') return genres.split(',').map(g => g.trim()).filter(Boolean)
    return []
  }
  return (
    <div>
      <PageHeader title="Top Artists" subtitle="Artists you've been listening to most">
        <TimeRangeSelector value={timeRange} onChange={setTimeRange} />
      </PageHeader>
      {error && <ErrorMessage message={error} />}
      {loading && <LoadingSkeleton rows={10} />}
      {!loading && !error && (
        <div className={s.grid}>
          {artists.map((a, i) => (
            <div key={a.spotify_artist_id} className={s.card}>
              <div className={s.rankBadge}>#{i + 1}</div>
              {a.image_url
                ? <img src={a.image_url} alt={a.artist_name} className={s.img} />
                : <div className={s.imgFallback}>{a.artist_name?.slice(0,2)?.toUpperCase()}</div>
              }
              <div className={s.info}>
                <span className={s.name}>{a.artist_name}</span>
                <div className={s.genres}>
                  {getGenres(a.genres).slice(0, 2).map(g => (
                    <span key={g} className={`tag tag-purple ${s.genreTag}`}>{g}</span>
                  ))}
                </div>
                {a.followers != null && (
                  <span className={s.followers}>
                    {a.followers > 1000000
                      ? `${(a.followers / 1000000).toFixed(1)}M followers`
                      : a.followers > 1000
                      ? `${(a.followers / 1000).toFixed(0)}K followers`
                      : `${a.followers} followers`}
                  </span>
                )}
              </div>
              {a.popularity != null && (
                <div className={s.popBar}>
                  <div className={s.popFill} style={{ width: `${a.popularity}%` }} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
