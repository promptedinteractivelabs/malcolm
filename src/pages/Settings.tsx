import { useState } from 'react'
import { useStore } from '../lib/store'

export default function Settings() {
  const { oddsApiKey, claudeApiKey, setOddsApiKey, setClaudeApiKey } = useStore()
  const [odds, setOdds] = useState(oddsApiKey)
  const [claude, setClaude] = useState(claudeApiKey)
  const [saved, setSaved] = useState(false)

  const save = () => {
    setOddsApiKey(odds)
    setClaudeApiKey(claude)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const clearHistory = () => {
    localStorage.removeItem('malcolm_history')
    localStorage.removeItem('malcolm_watchlist')
    window.location.reload()
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-m-bright">Settings</h1>
        <p className="text-sm text-m-dim mt-1">API keys and preferences</p>
      </div>

      <div className="space-y-8 max-w-2xl">
        <section className="rounded-xl p-6 bg-m-surface border border-m-border">
          <h2 className="text-xs font-bold text-m-dim uppercase tracking-widest mb-6">API Keys</h2>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-m-dim uppercase tracking-wider mb-2">The Odds API Key</label>
              <input type="password" value={odds} onChange={e => setOdds(e.target.value)}
                className="w-full bg-m-bg border border-m-border rounded-lg px-4 py-3 text-sm text-m-bright font-mono placeholder-m-dim focus:border-m-accent outline-none transition-colors"
                placeholder="Enter your Odds API key" />
              <p className="text-xs text-m-dim mt-2">
                Get yours at <a href="https://the-odds-api.com" target="_blank" rel="noreferrer" className="text-m-accent hover:underline">the-odds-api.com</a> — or set <code className="text-m-accent">ODDS_API_KEY</code> in Netlify env vars for server-side use.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-m-dim uppercase tracking-wider mb-2">Anthropic Claude API Key</label>
              <input type="password" value={claude} onChange={e => setClaude(e.target.value)}
                className="w-full bg-m-bg border border-m-border rounded-lg px-4 py-3 text-sm text-m-bright font-mono placeholder-m-dim focus:border-m-accent outline-none transition-colors"
                placeholder="For deep analysis (optional)" />
              <p className="text-xs text-m-dim mt-2">
                Get yours at <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" className="text-m-accent hover:underline">console.anthropic.com</a>
              </p>
            </div>
          </div>

          <button onClick={save}
            className="mt-6 px-6 py-3 rounded-lg font-semibold text-sm text-m-green border border-m-green/30 transition-all hover:brightness-110"
            style={{ background: 'linear-gradient(135deg, rgba(0,230,118,0.12), rgba(0,230,118,0.04))' }}>
            {saved ? '✓ Saved' : 'Save Keys'}
          </button>
        </section>

        <section className="rounded-xl p-6 bg-m-surface border border-m-border">
          <h2 className="text-xs font-bold text-m-dim uppercase tracking-widest mb-6">How It Works</h2>
          <div className="space-y-3 text-sm text-m-dim leading-relaxed">
            <p>Malcolm scans live odds from 10+ bookmakers and runs three edge-detection heuristics on each line:</p>
            <div className="space-y-2 ml-4">
              <p><span className="text-m-green font-semibold">1. Line Discrepancy</span> — detects significant price gaps between books</p>
              <p><span className="text-m-green font-semibold">2. Overround Analysis</span> — flags low-vig books with sharp implied probabilities</p>
              <p><span className="text-m-green font-semibold">3. Outlier Detection</span> — identifies books deviating 20%+ from median</p>
            </div>
            <p className="mt-4">
              Confidence score (0–100%) → <span className="text-m-green">Green (≥40%)</span> investigate · <span className="text-m-yellow">Yellow (20–39%)</span> monitor · <span className="text-m-red">Red (&lt;20%)</span> pass
            </p>
          </div>
        </section>

        <section className="rounded-xl p-6 bg-m-surface border border-m-border">
          <h2 className="text-xs font-bold text-m-dim uppercase tracking-widest mb-4">Data</h2>
          <p className="text-sm text-m-dim mb-4">Clear all local watchlist and history data.</p>
          <button onClick={clearHistory}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-m-red bg-m-red/[0.08] border border-m-red/30 transition-all hover:bg-m-red/20">
            Clear All Data
          </button>
        </section>
      </div>
    </div>
  )
}
