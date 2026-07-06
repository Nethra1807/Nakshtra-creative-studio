import type { Config } from "tailwindcss";

// Design tokens for the public marketing site (Phase 3). See design notes
// in the Phase 3 implementation summary for the reasoning behind this
// specific palette/type pairing — deliberately not the "cream + serif +
// terracotta" default that AI-generated sites cluster around.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14162B",
        paper: "#FBF8F2",
        gold: "#C89B4A",
        teal: "#1F4B46",
        "warm-gray": "#8A8473",
        // Added for Contact's form validation errors — checked at
        // roughly 5.5:1 against paper before use, same as every other
        // text color in this system. Muted/brick tone chosen to stay in
        // the palette's warm family rather than an alarm-red that would
        // clash with "calm, premium, restrained."
        danger: "#A6483A",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
        mono: ["var(--font-mono)"],
      },
      maxWidth: {
        content: "72rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
