import { useState } from 'react'
import Sidebar from './Sidebar.jsx'
import Overview from './listener/Overview.jsx'
import TopTracks from './listener/TopTracks.jsx'
import TopArtists from './listener/TopArtists.jsx'
import Trends from './listener/Trends.jsx'
import UniquenessView from './UniquenessView.jsx'
import ExportUserData from './ExportUserData.jsx'
import CreatorOverview from './creator/CreatorOverview.jsx'
import TrackPerformance from './creator/TrackPerformance.jsx'
import AudienceInsights from './creator/AudienceInsights.jsx'
import GrowthAnalytics from './creator/GrowthAnalytics.jsx'
import s from './Dashboard.module.css'

export default function Dashboard({ user, onLogout, onUserUpdate }) {
  const [activeView, setActiveView] = useState('overview')

  const isCreator = user?.role === 'creator'

  function renderView() {
    if (isCreator) {
      switch (activeView) {
        case 'overview':          return <CreatorOverview />
        case 'track_performance': return <TrackPerformance />
        case 'audience':          return <AudienceInsights />
        case 'growth':            return <GrowthAnalytics />
        case 'export':            return <ExportUserData />
        default:                  return <CreatorOverview />
      }
    }
    switch (activeView) {
      case 'overview':   return <Overview />
      case 'top_tracks': return <TopTracks />
      case 'top_artists':return <TopArtists />
      case 'trends':     return <Trends />
      case 'uniqueness': return <UniquenessView />
      case 'export':     return <ExportUserData />
      default:           return <Overview />
    }
  }

  return (
    <div className={s.layout}>
      <Sidebar
        user={user}
        activeView={activeView}
        onNav={setActiveView}
        onLogout={onLogout}
      />
      <main className={s.main}>
        <div className={s.content} key={activeView}>
          {renderView()}
        </div>
      </main>
    </div>
  )
}
