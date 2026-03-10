import { create } from 'zustand'
import type { SignalEvent } from './analysis'

interface WatchlistItem {
  id: string;
  event: SignalEvent;
  savedAt: string;
  notes: string;
}

interface MalcolmStore {
  // API keys
  oddsApiKey: string;
  claudeApiKey: string;
  setOddsApiKey: (key: string) => void;
  setClaudeApiKey: (key: string) => void;

  // Scan state
  activeSport: string;
  activeLeague: string;
  activeMarket: string;
  signalFilter: string;
  events: SignalEvent[];
  loading: boolean;
  error: string;
  lastScan: Date | null;
  scanStatus: string;
  expandedCard: string | null;

  setActiveSport: (s: string) => void;
  setActiveLeague: (l: string) => void;
  setActiveMarket: (m: string) => void;
  setSignalFilter: (f: string) => void;
  setEvents: (e: SignalEvent[]) => void;
  setLoading: (l: boolean) => void;
  setError: (e: string) => void;
  setLastScan: (d: Date | null) => void;
  setScanStatus: (s: string) => void;
  setExpandedCard: (id: string | null) => void;

  // Watchlist
  watchlist: WatchlistItem[];
  addToWatchlist: (event: SignalEvent, notes?: string) => void;
  removeFromWatchlist: (id: string) => void;

  // History
  history: Array<{ events: SignalEvent[]; scannedAt: string; sport: string }>;
  addToHistory: (events: SignalEvent[], sport: string) => void;
}

export const useStore = create<MalcolmStore>((set, get) => ({
  oddsApiKey: localStorage.getItem('malcolm_odds_key') || '',
  claudeApiKey: localStorage.getItem('malcolm_claude_key') || '',
  setOddsApiKey: (key) => { localStorage.setItem('malcolm_odds_key', key); set({ oddsApiKey: key }); },
  setClaudeApiKey: (key) => { localStorage.setItem('malcolm_claude_key', key); set({ claudeApiKey: key }); },

  activeSport: 'basketball',
  activeLeague: 'all',
  activeMarket: 'all',
  signalFilter: 'all',
  events: [],
  loading: false,
  error: '',
  lastScan: null,
  scanStatus: '',
  expandedCard: null,

  setActiveSport: (s) => set({ activeSport: s, activeLeague: 'all', events: [], error: '' }),
  setActiveLeague: (l) => set({ activeLeague: l, events: [], error: '' }),
  setActiveMarket: (m) => set({ activeMarket: m }),
  setSignalFilter: (f) => set({ signalFilter: f }),
  setEvents: (e) => set({ events: e }),
  setLoading: (l) => set({ loading: l }),
  setError: (e) => set({ error: e }),
  setLastScan: (d) => set({ lastScan: d }),
  setScanStatus: (s) => set({ scanStatus: s }),
  setExpandedCard: (id) => set({ expandedCard: id }),

  watchlist: JSON.parse(localStorage.getItem('malcolm_watchlist') || '[]'),
  addToWatchlist: (event, notes = '') => {
    const item: WatchlistItem = { id: `${event.id}_${event._market}_${Date.now()}`, event, savedAt: new Date().toISOString(), notes };
    const next = [...get().watchlist, item];
    localStorage.setItem('malcolm_watchlist', JSON.stringify(next));
    set({ watchlist: next });
  },
  removeFromWatchlist: (id) => {
    const next = get().watchlist.filter(w => w.id !== id);
    localStorage.setItem('malcolm_watchlist', JSON.stringify(next));
    set({ watchlist: next });
  },

  history: JSON.parse(localStorage.getItem('malcolm_history') || '[]'),
  addToHistory: (events, sport) => {
    const entry = { events, scannedAt: new Date().toISOString(), sport };
    const next = [entry, ...get().history].slice(0, 50);
    localStorage.setItem('malcolm_history', JSON.stringify(next));
    set({ history: next });
  },
}))
