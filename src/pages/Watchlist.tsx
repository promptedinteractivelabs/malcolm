import { MARKET_LABELS, type MarketKey } from '../lib/sports'
import { useStore } from '../lib/store'

const SIG_COLOR: Record<string, string> = { green: '#00e676', yellow: '#ffc400', red: '#ff1744' }

export default function Watchlist() {
  const { watchlist, removeFromWatchlist } = useStore()

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-m-bright">Watchlist</h1>
        <p className="text-sm text-m-dim mt-1">Saved signals for tracking</p>
      </div>

      {!watchlist.length && (
        <div className="text-center py-20 text-m-dim">
          <div className="text-4xl mb-4 opacity-30">★</div>
          <div className="text-lg font-semibold text-m-bright mb-2">No saved signals</div>
          <div className="text-sm">Save interesting signals from the scanner to track them here.</div>
        </div>
      )}

      <div className="space-y-3">
        {watchlist.map(item => {
          const ev = item.event
          const sig = ev.analysis.signal
          const c = SIG_COLOR[sig]
          return (
            <div key={item.id} className="rounded-lg p-5 bg-m-surface relative overflow-hidden"
              style={{ border: `1px solid ${c}50`, borderLeft: `3px solid ${c}` }}>
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-semibold text-sm text-m-bright">{ev.home_team} vs {ev.away_team}</div>
                  <div className="text-xs text-m-dim mt-1">
                    {ev.sport_title} · {MARKET_LABELS[ev._market]} · {new Date(ev.commence_time).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </div>
                  <ul className="mt-3 space-y-1">
                    {ev.analysis.reasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-m-dim">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: c, opacity: 0.6 }} />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase font-mono"
                    style={{ color: c, background: `${c}15`, border: `1px solid ${c}40` }}>
                    {ev.analysis.confidence}%
                  </span>
                  <button onClick={() => removeFromWatchlist(item.id)}
                    className="text-xs px-2 py-1 rounded bg-m-red/[0.08] text-m-red hover:bg-m-red/20 transition-all">✕</button>
                </div>
              </div>
              <div className="text-[10px] text-m-dim mt-3">Saved {new Date(item.savedAt).toLocaleDateString()}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
