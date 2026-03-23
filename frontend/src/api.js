const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

function getToken() {
  return localStorage.getItem('sa_token')
}

async function request(path, options = {}) {
  const token = getToken()
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${API_URL}/api${path}`, { ...options, headers })
  const data = await res.json()

  if (!data.success) {
    const err = new Error(data.error || 'Request failed')
    err.status = res.status
    throw err
  }
  return data.data
}

// ── Auth ──────────────────────────────────────────────────
export function getSpotifyLoginUrl() {
  return `${API_URL}/api/auth/spotify_login`
}

export async function loginWithEmail(email, password) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const data = await res.json()
  if (!data.success) throw new Error(data.error || 'Login failed')
  return data.data
}

export async function registerWithEmail(email, password, displayName) {
  const res = await fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, display_name: displayName }),
  })
  const data = await res.json()
  if (!data.success) throw new Error(data.error || 'Registration failed')
  return data.data
}

export async function logout() {
  try {
    await request('/auth/logout', { method: 'POST' })
  } catch (_) {}
  localStorage.removeItem('sa_token')
  localStorage.removeItem('sa_user')
}

// ── User ──────────────────────────────────────────────────
export async function getProfile() {
  return request('/user/profile')
}

export async function setRole(role) {
  return request('/user/role', {
    method: 'POST',
    body: JSON.stringify({ role }),
  })
}

export async function updateProfile(data) {
  return request('/user/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function exportUserData(format = 'json', section = 'all') {
  const token = getToken()
  const res = await fetch(`${API_URL}/api/user/export?format=${format}&section=${section}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return res
}

// ── Listener ─────────────────────────────────────────────
export async function getListenerOverview(timeRange = 'medium_term') {
  return request(`/listener/overview?time_range=${timeRange}`)
}

export async function getTopTracks(timeRange = 'medium_term') {
  return request(`/listener/top_tracks?time_range=${timeRange}`)
}

export async function getTopArtists(timeRange = 'medium_term') {
  return request(`/listener/top_artists?time_range=${timeRange}`)
}

export async function getTrends() {
  return request('/listener/trends')
}

// ── Creator ───────────────────────────────────────────────
export async function getCreatorOverview() {
  return request('/creator/overview')
}

export async function getTrackPerformance() {
  return request('/creator/track_performance')
}

export async function getAudienceInsights() {
  return request('/creator/audience_insights')
}

export async function getGrowthAnalytics() {
  return request('/creator/growth_analytics')
}

// ── Stats ─────────────────────────────────────────────────
export async function getUniquenessScore() {
  return request('/stats/uniqueness')
}

// ── Global Spotify stats (public benchmarks) ─────────────
export const GLOBAL_STATS = {
  monthly_active_users: '678M+',
  songs_available: '100M+',
  artists_on_platform: '11M+',
  avg_listening_hours: 42,
  avg_danceability: 0.65,
  avg_energy: 0.62,
  avg_acousticness: 0.35,
  avg_valence: 0.50,
  avg_tempo: 120,
  top_genres: ['Pop', 'Hip-Hop', 'Rock', 'Latin', 'R&B', 'Electronic'],
}
