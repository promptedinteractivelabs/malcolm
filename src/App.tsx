import { Routes, Route, NavLink, useLocation } from 'react-router-dom'
import Signals from './pages/Signals'
import Watchlist from './pages/Watchlist'
import History from './pages/History'
import Settings from './pages/Settings'

const NAV = [
  { to: '/', label: 'Signals', icon: '◈', desc: 'Live scanner' },
  { to: '/watchlist', label: 'Watchlist', icon: '★', desc: 'Saved picks' },
  { to: '/history', label: 'History', icon: '◷', desc: 'Signal analytics' },
  { to: '/settings', label: 'Settings', icon: '⚙', desc: 'API keys & prefs' },
]

export default function App() {
  return (
    <div className="min-h-screen flex bg-m-bg font-display text-m-text">
      {/* Grid overlay */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-20"
        style={{ backgroundImage: 'linear-gradient(rgba(30,35,48,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(30,35,48,0.4) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />

      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 sticky top-0 h-screen flex flex-col bg-m-surface border-r border-m-border z-10">
        <div className="p-5 flex items-center gap-3 border-b border-m-border">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center text-base"
            style={{ background: 'linear-gradient(135deg, rgba(0,230,118,0.2), rgba(79,195,247,0.15))', border: '1px solid rgba(0,230,118,0.3)' }}>
            ◈
          </div>
          <div>
            <div className="font-bold text-sm text-m-bright tracking-tight">MALCOLM</div>
            <div className="text-[10px] text-m-dim tracking-[0.1em] uppercase">Line Scanner</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-all ${
                  isActive ? 'bg-m-accent/[0.08] text-m-accent border border-m-accent/[0.15]' : 'text-m-dim border border-transparent hover:bg-m-surface-h'
                }`
              }>
              <span className="text-base w-5 text-center">{n.icon}</span>
              <div>
                <div className="font-medium">{n.label}</div>
                <div className="text-[10px] text-m-dim mt-0.5">{n.desc}</div>
              </div>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-m-border text-[10px] text-m-dim">
          MALCOLM v1.0 · Research only
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 relative z-[2]">
        <div className="max-w-6xl mx-auto p-8">
          <Routes>
            <Route path="/" element={<Signals />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/history" element={<History />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}
