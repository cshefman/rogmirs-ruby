/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Ruby crimson + gold palette
      colors: {
        bg0: "#0a0405",
        bg1: "#150709",
        bg2: "#1e0c10",
        ruby: "#c1121f",
        "ruby-bright": "#e23b3b",
        "ruby-deep": "#6e0b14",
        "ruby-glow": "#ff4d4d",
        ice: "#ffe2d6",
        gold: "#e9bd4c",
        "gold-bright": "#f7da86",
        "gold-deep": "#a9781d",
        ink: "#f6ece8",
        mut: "#c39a96",
        mut2: "#8a6a68",
        lock: "#4a2a2c",
        "lock-ink": "#9a6f6c",
        // damage-type chip colours
        fire: "#ff8a5c",
        force: "#b9a3ff",
        heal: "#7fe0b0",
      },
      fontFamily: {
        // brief §5.4
        title: ["'Cinzel Decorative'", "serif"],
        cinzel: ["'Cinzel'", "serif"],
        body: ["'Spectral'", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
