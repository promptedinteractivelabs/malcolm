import { useState } from 'react'
import type { SignalEvent } from '../lib/analysis'
import { MARKET_LABELS } from '../lib/sports'
import { useStore } from '../lib/store'

const SC: Record<string, string> = { green: '#00e676', yellow: '#ffc400', red: '#ff1744' }
const IMPACT: Record<string, string> = { High: '#ff1744', Medium: '#ffc400', Low: '#6b7280' }
const REC_LABELS: Record<string, [string, string]> = {
  green_investigate: ['INVESTIGATE', '#00e676'],
  yellow_monitor: ['MONITOR', '#ffc400'],
  red_pass: ['PASS', '#ff1744'],
}

interface InjuryInfo { player: string; status: string; impact: string; note: string }
interface FormInfo { last5: string; streak: string; note: string }
interface DeepResult {
  verdict: string; sharpRating: number; recommendation: string;
  injuries: { home: InjuryInfo[]; away: InjuryInfo[] };
  form: { home: FormInfo | null; away: FormInfo | null };
  h2h: { season_record: string; note: string } | null;
  lineMovement: { open: string; current: string; direction: string; note: string } | null;
  situational: string[];
  keyInsight: string; bestAngle: string;
}

function InjuryRow({ inj }: { inj: InjuryInfo }) {
  return (
    <div className="flex items-center gap-2 text-xs py-1">
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: IMPACT[inj.impact] || '#6b7280' }} />
      <span className="text-m-bright font-medium">{inj.player}</span>
      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider"
        style={{ background: `${IMPACT[inj.impact] || '#6b7280'}20`, color: IMPACT[inj.impact] || '#6b7280' }}>
        {inj.status}
      </span>
      <span className="text-m-dim">{inj.note}</span>
    </div>
  )
}

function FormBadge({ form, label }: { form: FormInfo | null; label: string }) {
  if (!form) return null
  const isWin = form.streak?.startsWith('W')
  return (
    <div className="flex-1 rounded-lg p-3 bg-m-bg border border-m-border/50">
      <div className="text-[9px] text-m-dim uppercase tracking-widest mb-2">{label}</div>
      <div className="flex items-center gap-3">
        <span className="text-lg font-bold font-mono text-m-bright">{form.last5}</span>
        <span className="px-2 py-0.5 rounded text-[10px] font-bold"
          style={{ background: isWin ? '#00e67620' : '#ff174420', color: isWin ? '#00e676' : '#ff1744' }}>
          {form.streak}
        </span>
      </div>
      <div className="text-[10px] text-m-dim mt-1">{form.note}</div>
    </div>
  )
}

export default function SignalCard({ event, expanded, onToggle }: {
  event: SignalEvent; expanded: boolean; onToggle: () => void;
}) {
  const [deep, setDeep] = useState<DeepResult | null>(null)
  const [loading, setLoading] = useState(false)
  const { claudeApiKey, addToWatchlist } = useStore()
  const sig = event.analysis.signal
  const c = SC[sig]
  const label = sig === 'green' ? 'INVESTIGATE' : sig === 'yellow' ? 'MONITOR' : 'PASS'
  const time = new Date(event.commence_time)

  const runDeep = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (loading || deep || !claudeApiKey) return
    setLoading(true)
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event, market: event._market, analysis: event.analysis, claudeApiKey }),
      })
      setDeep(await res.json())
    } catch {
      setDeep({ verdict: 'Analysis failed', sharpRating: 0, recommendation: 'red_pass', injuries: { home: [], away: [] }, form: { home: null, away: null }, h2h: null, lineMovement: null, situational: [], keyInsight: 'Error', bestAngle: 'N/A' })
    }
    setLoading(false)
  }

  const [recLabel, recColor] = deep?.recommendation ? (REC_LABELS[deep.recommendation] || ['REVIEW', '#4fc3f7']) : ['', '']
  const hasInjuries = deep?.injuries && (deep.injuries.home?.length > 0 || deep.injuries.away?.length > 0)

  return (
    <div onClick={onToggle}
      className="rounded-lg p-5 mb-3 cursor-pointer relative overflow-hidden transition-all bg-m-surface"
      style={{ border: `1px solid ${c}50`, borderLeft: `3px solid ${c}` }}>
      <div className="absolute top-0 left-0 w-32 h-full pointer-events-none" style={{ background: `linear-gradient(90deg, ${c}08, transparent)` }} />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex justify-between items-start mb-3">
          <div>
            <div className="font-semibold text-sm text-m-bright">{event.home_team} vs {event.away_team}</div>
            <div className="text-xs text-m-dim mt-1">
              {event.sport_title} · {MARKET_LABELS[event._market]} · {time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · {event.analysis.bookmakerCount} books
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase font-mono"
              style={{ color: c, background: `${c}15`, border: `1px solid ${c}40` }}>{label}</span>
            <span className="text-xs text-m-dim font-mono">{event.analysis.confidence}%</span>
          </div>
        </div>

        {/* Confidence bar */}
        <div className="w-full h-[3px] rounded-full bg-m-border mb-3 overflow-hidden">
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${event.analysis.confidence}%`, background: c }} />
        </div>

        {expanded && (
          <div className="animate-fade-in">
            {/* Signals */}
            <ul className="space-y-1 mb-4">
              {event.analysis.reasons.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-m-dim">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: c, opacity: 0.6 }} />
                  {r}
                </li>
              ))}
            </ul>

            {/* Odds table */}
            <div className="overflow-x-auto mb-4 rounded-lg bg-m-bg">
              <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr className="border-b border-m-border">
                    <th className="text-left p-2 text-m-dim font-medium text-[10px] uppercase tracking-wider">Outcome</th>
                    {event.bookmakers?.slice(0, 6).map(bk => (
                      <th key={bk.title} className="text-center p-2 text-m-dim font-medium text-[9px]">{bk.title}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(event.analysis.outcomeData).map(([k, ocs]) => {
                    const prices = ocs.map(o => o.price)
                    return (
                      <tr key={k} className="border-b border-m-border/20">
                        <td className="p-2 font-medium text-m-bright">
                          {ocs[0]?.name}{ocs[0]?.point !== undefined ? ` (${ocs[0].point > 0 ? '+' : ''}${ocs[0].point})` : ''}
                        </td>
                        {event.bookmakers?.slice(0, 6).map(bk => {
                          const m = ocs.find(o => o.bookmaker === bk.title)
                          const isMax = m && m.price === Math.max(...prices)
                          const isMin = m && m.price === Math.min(...prices) && prices.length > 2
                          return (
                            <td key={bk.title} className="text-center p-2 font-mono"
                              style={{ color: isMax ? '#00e676' : isMin ? '#ff1744' : undefined, fontWeight: isMax || isMin ? 600 : 400 }}>
                              {m ? (m.price > 0 ? `+${m.price}` : m.price) : '—'}
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 mb-2">
              {claudeApiKey && (
                <button onClick={runDeep} disabled={loading || !!deep}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold bg-m-accent/10 border border-m-accent/30 text-m-accent disabled:opacity-40 transition-all hover:brightness-110">
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <svg width="12" height="12" viewBox="0 0 16 16" className="animate-spin">
                        <circle cx="8" cy="8" r="6" fill="none" stroke="#4fc3f7" strokeWidth="2" strokeDasharray="28" strokeDashoffset="8" strokeLinecap="round" />
                      </svg>
                      Researching — injuries, form, lines...
                    </span>
                  ) : deep ? '✓ Full Analysis Complete' : '⚡ Malcolm Full Analysis'}
                </button>
              )}
              <button onClick={(e) => { e.stopPropagation(); addToWatchlist(event); }}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-m-yellow/10 border border-m-yellow/30 text-m-yellow transition-all hover:brightness-110">
                ★ Watchlist
              </button>
            </div>

            {/* ═══ FULL ANALYSIS PANEL ═══ */}
            {deep && (
              <div className="mt-4 space-y-4">

                {/* Verdict + Rating + Recommendation */}
                <div className="rounded-lg p-4 border" style={{ background: `${recColor || '#4fc3f7'}06`, borderColor: `${recColor || '#4fc3f7'}25` }}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#4fc3f7' }}>⚡ Malcolm Analysis</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: recColor, background: `${recColor}20`, border: `1px solid ${recColor}40` }}>
                        {recLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-m-dim uppercase tracking-wider">Sharp</span>
                      <div className="flex gap-0.5">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <div key={i} className="w-2 h-3 rounded-sm" style={{
                            background: i < (deep.sharpRating || 0)
                              ? (deep.sharpRating >= 7 ? '#00e676' : deep.sharpRating >= 4 ? '#ffc400' : '#ff1744')
                              : '#1e2330'
                          }} />
                        ))}
                      </div>
                      <span className="text-xs font-bold font-mono ml-1" style={{
                        color: deep.sharpRating >= 7 ? '#00e676' : deep.sharpRating >= 4 ? '#ffc400' : '#ff1744'
                      }}>{deep.sharpRating}/10</span>
                    </div>
                  </div>
                  <div className="text-sm text-m-text leading-relaxed">{deep.verdict}</div>
                </div>

                {/* Best Angle callout */}
                {deep.bestAngle && deep.bestAngle !== 'N/A' && (
                  <div className="rounded-lg p-3 bg-m-green/[0.06] border border-m-green/20">
                    <div className="text-[9px] text-m-green uppercase tracking-widest font-bold mb-1">Best Angle</div>
                    <div className="text-xs text-m-bright">{deep.bestAngle}</div>
                  </div>
                )}

                {/* Key Insight */}
                {deep.keyInsight && deep.keyInsight !== 'Error' && (
                  <div className="rounded-lg p-3 bg-m-accent/[0.06] border border-m-accent/20">
                    <div className="text-[9px] text-m-accent uppercase tracking-widest font-bold mb-1">Key Insight</div>
                    <div className="text-xs text-m-text">{deep.keyInsight}</div>
                  </div>
                )}

                {/* Two-column: Form + H2H */}
                <div className="flex gap-3">
                  <FormBadge form={deep.form?.home} label={event.home_team} />
                  <FormBadge form={deep.form?.away} label={event.away_team} />
                </div>

                {/* Head-to-Head */}
                {deep.h2h && (
                  <div className="rounded-lg p-3 bg-m-bg border border-m-border/50">
                    <div className="text-[9px] text-m-dim uppercase tracking-widest mb-1">Head-to-Head This Season</div>
                    <div className="text-xs text-m-bright font-medium">{deep.h2h.season_record}</div>
                    <div className="text-[10px] text-m-dim mt-1">{deep.h2h.note}</div>
                  </div>
                )}

                {/* Line Movement */}
                {deep.lineMovement && (
                  <div className="rounded-lg p-3 bg-m-bg border border-m-border/50">
                    <div className="text-[9px] text-m-dim uppercase tracking-widest mb-2">Line Movement</div>
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                        <span className="text-m-dim">Open:</span>{' '}
                        <span className="text-m-bright font-mono font-medium">{deep.lineMovement.open}</span>
                      </div>
                      <span style={{ color: deep.lineMovement.direction === 'up' ? '#00e676' : deep.lineMovement.direction === 'down' ? '#ff1744' : '#6b7280' }}>
                        {deep.lineMovement.direction === 'up' ? '▲' : deep.lineMovement.direction === 'down' ? '▼' : '—'}
                      </span>
                      <div>
                        <span className="text-m-dim">Current:</span>{' '}
                        <span className="text-m-bright font-mono font-medium">{deep.lineMovement.current}</span>
                      </div>
                    </div>
                    <div className="text-[10px] text-m-dim mt-1">{deep.lineMovement.note}</div>
                  </div>
                )}

                {/* Injuries */}
                {hasInjuries && (
                  <div className="rounded-lg p-3 bg-m-bg border border-m-border/50">
                    <div className="text-[9px] text-m-dim uppercase tracking-widest mb-2">Injury Report</div>
                    {deep.injuries.home?.length > 0 && (
                      <div className="mb-2">
                        <div className="text-[9px] text-m-dim uppercase tracking-wider mb-1">{event.home_team}</div>
                        {deep.injuries.home.map((inj, i) => <InjuryRow key={i} inj={inj} />)}
                      </div>
                    )}
                    {deep.injuries.away?.length > 0 && (
                      <div>
                        <div className="text-[9px] text-m-dim uppercase tracking-wider mb-1">{event.away_team}</div>
                        {deep.injuries.away.map((inj, i) => <InjuryRow key={i} inj={inj} />)}
                      </div>
                    )}
                  </div>
                )}

                {/* Situational factors */}
                {deep.situational?.length > 0 && (
                  <div className="rounded-lg p-3 bg-m-bg border border-m-border/50">
                    <div className="text-[9px] text-m-dim uppercase tracking-widest mb-2">Situational Factors</div>
                    <div className="space-y-1">
                      {deep.situational.map((s, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-m-dim">
                          <span className="text-m-yellow mt-0.5">▸</span> {s}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
