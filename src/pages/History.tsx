import { useState } from 'react'
import { MARKET_LABELS, type MarketKey } from '../lib/sports'
import { useStore } from '../lib/store'

const SIG_COLOR: Record<string, string> = { green: '#00e676', yellow: '#ffc400', red: '#ff1744' }

export default function History() {
  const { history } = useStore()
  const [filterSig, setFilterSig] = useState('')

  const allSignals = history.flatMap(h => h.events.map(e => ({ ...e, scannedAt: h.scannedAt })))
  const filtered = filterSig ? allSignals.filter(e => e.analysis.signal === filterSig) : allSignals

  const gc = allSignals.filter(e => e.analysis.signal === 'green').length
  const yc = allSignals.filter(e => e.analysis.signal === 'yellow').length
  const rc = allSignals.filter(e => e.analysis.signal === 'red').length
  const avgConf = allSignals.length ? Math.round(allSignals.reduce((a, e) => a + e.analysis.confidence, 0) / allSignals.length) : 0

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-m-bright">Signal History</h1>
        <p className="text-sm text-m-dim mt-1">{history.length} scan{history.length !== 1 ? 's' : ''} · {allSignals.length} total signals</p>
      </div>

      {allSignals.length > 0 && (
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="rounded-lg p-5 bg-m-surface border border-m-border">
            <div className="text-[10px] text-m-dim uppercase tracking-widest mb-2">Total Scanned</div>
            <div className="text-3xl font-bold font-mono text-m-bright">{allSignals.length}</div>
          </div>
          {[['Investigate', gc, '#00e676'], ['Monitor', yc, '#ffc400'], ['Pass', rc, '#ff1744']].map(([l, v, c]) => (
            <div key={l as string} className="rounded-lg p-5 bg-m-surface border border-m-border">
              <div className="text-[10px] text-m-dim uppercase tracking-widest mb-2">{l as string}</div>
              <div className="text-3xl font-bold font-mono" style={{ color: c as string }}>{v as number}</div>
              <div className="text-xs text-m-dim mt-1 font-mono">
                {allSignals.length ? Math.round(((v as number) / allSignals.length) * 100) : 0}%
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2 mb-6">
        {['', 'green', 'yellow', 'red'].map(f => {
          const labels: Record<string, string> = { '': 'All', green: '● Green', yellow: '● Yellow', red: '● Red' }
          const colors: Record<string, string> = { green: 'text-m-green border-m-green/30 bg-m-green/10', yellow: 'text-m-yellow border-m-yellow/30 bg-m-yellow/10', red: 'text-m-red border-m-red/30 bg-m-red/10' }
          return (
            <button key={f} onClick={() => setFilterSig(filterSig === f ? '' : f)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-all ${
                filterSig === f ? (colors[f] || 'border-m-border-l bg-m-surface text-m-bright') : 'border-m-border text-m-dim'
              }`}>{labels[f]}</button>
          )
        })}
      </div>

      {!allSignals.length && (
        <div className="text-center py-20 text-m-dim">
          <div className="text-4xl mb-4 opacity-30">◷</div>
          <div className="text-lg font-semibold text-m-bright mb-2">No history yet</div>
          <div className="text-sm">Run your first scan to start tracking signals.</div>
        </div>
      )}

      <div className="space-y-2">
        {filtered.slice(0, 100).map((e, i) => (
          <div key={`${e.id}_${e._market}_${i}`}
            className="flex items-center gap-4 rounded-lg px-5 py-3 bg-m-surface border border-m-border">
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: SIG_COLOR[e.analysis.signal] }} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-m-bright truncate">{e.home_team} vs {e.away_team}</div>
              <div className="text-xs text-m-dim">{e.sport_title} · {MARKET_LABELS[e._market]}</div>
            </div>
            <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase font-mono"
              style={{ color: SIG_COLOR[e.analysis.signal], background: `${SIG_COLOR[e.analysis.signal]}15`, border: `1px solid ${SIG_COLOR[e.analysis.signal]}40` }}>
              {e.analysis.confidence}%
            </span>
            <span className="text-xs text-m-dim font-mono">
              {new Date(e.scannedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
