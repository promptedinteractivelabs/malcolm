export type MarketKey = "h2h" | "spreads" | "totals";

export interface LeagueConfig {
  key: string;
  label: string;
}

export interface SportConfig {
  leagues: LeagueConfig[];
  label: string;
  icon: string;
  markets: MarketKey[];
}

export const SPORTS: Record<string, SportConfig> = {
  basketball: {
    leagues: [
      { key: "basketball_nba", label: "NBA" },
      { key: "basketball_euroleague", label: "EuroLeague" },
      { key: "basketball_ncaab", label: "NCAAB" },
    ],
    label: "Basketball", icon: "🏀",
    markets: ["h2h", "spreads", "totals"],
  },
  soccer: {
    leagues: [
      { key: "soccer_epl", label: "EPL" },
      { key: "soccer_spain_la_liga", label: "La Liga" },
      { key: "soccer_germany_bundesliga", label: "Bundesliga" },
      { key: "soccer_italy_serie_a", label: "Serie A" },
      { key: "soccer_usa_mls", label: "MLS" },
      { key: "soccer_uefa_champs_league", label: "Champions League" },
    ],
    label: "Soccer", icon: "⚽",
    markets: ["h2h", "spreads", "totals"],
  },
  baseball: {
    leagues: [{ key: "baseball_mlb", label: "MLB" }],
    label: "Baseball", icon: "⚾",
    markets: ["h2h", "spreads", "totals"],
  },
  tennis: {
    leagues: [
      { key: "tennis_atp_french_open", label: "ATP French Open" },
      { key: "tennis_wta_french_open", label: "WTA French Open" },
      { key: "tennis_atp_wimbledon", label: "ATP Wimbledon" },
      { key: "tennis_wta_wimbledon", label: "WTA Wimbledon" },
      { key: "tennis_atp_us_open", label: "ATP US Open" },
      { key: "tennis_wta_us_open", label: "WTA US Open" },
    ],
    label: "Tennis", icon: "🎾",
    markets: ["h2h", "totals"],
  },
};

export const MARKET_LABELS: Record<MarketKey, string> = {
  h2h: "Moneyline",
  spreads: "Spread",
  totals: "O/U Totals",
};
