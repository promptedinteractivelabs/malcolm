/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        m: {
          bg: "#0a0c10",
          surface: "#12151c",
          "surface-h": "#181c26",
          border: "#1e2330",
          "border-l": "#2a3040",
          text: "#c8cdd8",
          dim: "#6b7280",
          bright: "#e8ecf4",
          green: "#00e676",
          red: "#ff1744",
          yellow: "#ffc400",
          accent: "#4fc3f7",
        },
      },
      fontFamily: {
        display: ["'Outfit'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
    },
  },
  plugins: [],
}
