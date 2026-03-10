import { useCallback } from 'react'
import { SPORTS, MARKET_LABELS, type MarketKey } from '../lib/sports'
import { analyzeOdds, type RawEvent, type SignalEvent } from '../lib/analysis'
import { useStore } from '../lib/store'
import SignalCard from '../components/SignalCard'

const BOOKMAKERS = 'draftkings,fanduel,betmgm,caesars,pointsbet,bovada,betonlineag,mybookieag,pinnacle,williamhill_us'

export default function Signals() {
  const s = useStore()

  const scan = useCallback(async () => {
    if (!s.oddsApiKey) { s.setError('Add your Odds API key in Settings first'); return }
    s.setLoading(true); s.setError(''); s.setEvents([]); s.setExpandedCard(null)

    const cfg = SPORTS[s.activeSport]
    if (!cfg) { s.setLoading(false); return }
    const leagues = s.activeLeague === 'all' ? cfg.leagues.map(l => l.key) : [s.activeLeague]
    const all: SignalEvent[] = []

    try {
      for (const lk of leagues) {
        for (const mk of cfg.markets) {
          s.setScanStatus(`Fetching ${cfg.leagues.find(l => l.key === lk)?.label || lk} — ${MARKET_LABELS[mk]}...`)
          try {
            const res = await fetch(`https://api.the-odds-api.com/v4/sports/${lk}/odds/?apiKey=${s.oddsApiKey}&regions=us,eu&markets=${mk}&oddsFormat=american&bookmakers=${BOOKMAKERS}`)
            if (!res.ok) {
              if (res.status === 401) throw new Error('Invalid Odds API key')
              if (res.status === 429) throw new Error('Rate limited — try again shortly')
              continue
            }
            const data: RawEvent[] = await res.json()
            data.forEach(ev => {
              if (!all.find(e => e.id === ev.id && e._market === mk)) {
                all.push({ ...ev, _market: mk, _league: lk, analysis: analyzeOdds(ev, mk) })
              }
            })
          } catch (err: any) {
            if (err.message?.includes('Invalid') || err.message?.includes('Rate')) throw err
          }
        }
      }

      if (!all.length) { s.setError('No events found — league may be off-season'); s.setLoading(false); s.setScanStatus(''); return }

      const order: Record<string, number> = { green: 0, yellow: 1, red: 2 }
      all.sort((a, b) => (order[a.analysis.signal] ?? 2) - (order[b.analysis.signal] ?? 2) || b.analysis.confidence - a.analysis.confidence)

      s.setEvents(all)
      s.setLastScan(new Date())
      s.addToHistory(all, s.activeSport)
      s.setScanStatus('')
    } catch (err: any) {
      s.setError(err.message || 'Scan failed')
      s.setScanStatus('')
    } finally { s.setLoading(false) }
  }, [s])

  const filtered = s.events.filter(ev => {
    if (s.activeMarket !== 'all' && ev._market !== s.activeMarket) return false
    if (s.signalFilter !== 'all' && ev.analysis.signal !== s.signalFilter) return false
    return true
  })

  const gc = s.events.filter(e => e.analysis.signal === 'green').length
  const yc = s.events.filter(e => e.analysis.signal === 'yellow').length
  const rc = s.events.filter(e => e.analysis.signal === 'red').length

  const pill = (active: boolean, color?: string) =>
    `px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-all border ${
      active ? `border-${color ? `[${color}]` : 'm-border-l'} bg-${color ? `[${color}]` : 'm-surface'}/10 text-${color ? `[${color}]` : 'm-bright'}`
        : 'border-m-border text-m-dim hover:bg-m-surface-h'
    }`

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-m-bright">Signal Scanner</h1>
          <p className="text-sm text-m-dim mt-1">Detect edge signals across bookmakers</p>
        </div>
        <button onClick={scan} disabled={s.loading}
          className="px-5 py-2.5 rounded-lg font-semibold text-sm text-m-green border border-m-green/30 disabled:opacity-40 transition-all hover:brightness-110"
          style={{ background: 'linear-gradient(135deg, rgba(0,230,118,0.12), rgba(0,230,118,0.04))' }}>
          {s.loading ? s.scanStatus || 'Scanning...' : '⟐ SCAN LINES'}
        </button>
      </div>

      {/* Sport tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {Object.entries(SPORTS).map(([key, cfg]) => (
          <button key={key} onClick={() => s.setActiveSport(key)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all border ${
              s.activeSport === key ? 'border-m-accent/40 bg-m-accent/[0.08] text-m-accent' : 'border-m-border text-m-dim hover:bg-m-surface-h'
            }`}>
            {cfg.icon} {cfg.label}
          </button>
        ))}
      </div>

      {/* League selector */}
      <div className="flex gap-2 mb-6 flex-wrap items-center">
        <span className="text-[10px] text-m-dim uppercase tracking-widest mr-1">League:</span>
        <button onClick={() => s.setActiveLeague('all')}
          className={`px-3 py-1 rounded-md text-xs font-medium transition-all border ${
            s.activeLeague === 'all' ? 'border-m-accent/40 bg-m-accent/10 text-m-accent' : 'border-m-border text-m-dim'
          }`}>All</button>
        {SPORTS[s.activeSport]?.leagues.map(l => (
          <button key={l.key} onClick={() => s.setActiveLeague(l.key)}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-all border ${
              s.activeLeague === l.key ? 'border-m-accent/40 bg-m-accent/10 text-m-accent' : 'border-m-border text-m-dim'
            }`}>{l.label}</button>
        ))}
      </div>

      {/* Stats */}
      {s.events.length > 0 && (
        <div className="grid grid-cols-5 gap-4 mb-6">
          {([['Total', s.events.length, ''], ['Investigate', gc, 'text-m-green'], ['Monitor', yc, 'text-m-yellow'], ['Pass', rc, 'text-m-red']] as const).map(([label, val, cls]) => (
            <div key={label} className="rounded-lg p-4 bg-m-surface border border-m-border">
              <div className="text-[10px] text-m-dim uppercase tracking-widest mb-2">{label}</div>
              <div className={`text-2xl font-bold font-mono ${cls || 'text-m-bright'}`}>{val}</div>
            </div>
          ))}
          <div className="rounded-lg p-4 bg-m-surface border border-m-border">
            <div className="text-[10px] text-m-dim uppercase tracking-widest mb-2">Last Scan</div>
            <div className="text-sm font-bold font-mono text-m-bright">
              {s.lastScan?.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}
            </div>
          </div>
        </div>
      )}

      {/* Market + Signal filters */}
      {s.events.length > 0 && (
        <div className="flex justify-between items-center flex-wrap gap-3 mb-6">
          <div className="flex gap-2">
            <button onClick={() => s.setActiveMarket('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-all ${s.activeMarket === 'all' ? 'border-m-border-l bg-m-surface text-m-bright' : 'border-m-border text-m-dim'}`}>
              All Markets
            </button>
            {SPORTS[s.activeSport]?.markets.map(m => (
              <button key={m} onClick={() => s.setActiveMarket(m)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-all ${s.activeMarket === m ? 'border-m-border-l bg-m-surface text-m-bright' : 'border-m-border text-m-dim'}`}>
                {MARKET_LABELS[m]}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {(['all', 'green', 'yellow', 'red'] as const).map(f => {
              const colors: Record<string, string> = { green: 'text-m-green border-m-green/30 bg-m-green/10', yellow: 'text-m-yellow border-m-yellow/30 bg-m-yellow/10', red: 'text-m-red border-m-red/30 bg-m-red/10' }
              return (
                <button key={f} onClick={() => s.setSignalFilter(s.signalFilter === f ? 'all' : f)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-all ${
                    s.signalFilter === f ? (colors[f] || 'border-m-border-l bg-m-surface text-m-bright') : 'border-m-border text-m-dim'
                  }`}>
                  {f === 'all' ? 'All' : `● ${f.charAt(0).toUpperCase() + f.slice(1)}`}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {s.error && (
        <div className="p-4 rounded-lg mb-4 text-sm bg-m-red/[0.08] border border-m-red/30 text-m-red">{s.error}</div>
      )}

      {s.loading && (
        <div className="flex items-center justify-center py-20 gap-3 text-sm text-m-dim">
          <svg width="18" height="18" viewBox="0 0 16 16" className="animate-spin">
            <circle cx="8" cy="8" r="6" fill="none" stroke="#4fc3f7" strokeWidth="2" strokeDasharray="28" strokeDashoffset="8" strokeLinecap="round" />
          </svg>
          {s.scanStatus || 'Scanning...'}
        </div>
      )}

      {!s.loading && filtered.map((ev, i) => (
        <div key={`${ev.id}_${ev._market}`} className="animate-fade-in" style={{ animationDelay: `${i * 0.04}s` }}>
          <SignalCard event={ev} expanded={s.expandedCard === `${ev.id}_${ev._market}`}
            onToggle={() => s.setExpandedCard(s.expandedCard === `${ev.id}_${ev._market}` ? null : `${ev.id}_${ev._market}`)} />
        </div>
      ))}

      {!s.loading && !s.events.length && !s.error && (
        <div className="text-center py-20 text-m-dim">
          <div className="text-5xl mb-4 opacity-30">◈</div>
          <div className="text-lg font-semibold text-m-bright mb-2">Ready to Scan</div>
          <div className="text-sm max-w-md mx-auto leading-relaxed">
            Select a sport & league, then hit <strong className="text-m-green">SCAN LINES</strong> to detect edge signals across bookmakers.
          </div>
          <div className="mt-5 text-xs">Covers: Moneyline · Spreads · O/U Totals across 10+ bookmakers</div>
        </div>
      )}
    </div>
  )
}
