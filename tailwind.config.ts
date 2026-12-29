import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Colours that change between dark and light mode are set in globals.css
      colors: {
        white: "rgb(var(--fg) / <alpha-value>)",
        obsidian: {
          950: "rgb(var(--ob-950) / <alpha-value>)",
          900: "rgb(var(--ob-900) / <alpha-value>)",
          850: "rgb(var(--ob-850) / <alpha-value>)",
          800: "rgb(var(--ob-800) / <alpha-value>)",
          700: "rgb(var(--ob-700) / <alpha-value>)",
        },
        slate: {
          100: "rgb(var(--slate-100) / <alpha-value>)",
          200: "rgb(var(--slate-200) / <alpha-value>)",
          300: "rgb(var(--slate-300) / <alpha-value>)",
          400: "rgb(var(--slate-400) / <alpha-value>)",
          500: "rgb(var(--slate-500) / <alpha-value>)",
          600: "rgb(var(--slate-600) / <alpha-value>)",
        },
        emerald: { 300: "rgb(var(--emerald-300) / <alpha-value>)", 400: "rgb(var(--emerald-400) / <alpha-value>)" },
        amber: { 300: "rgb(var(--amber-300) / <alpha-value>)", 400: "rgb(var(--amber-400) / <alpha-value>)" },
        rose: { 300: "rgb(var(--rose-300) / <alpha-value>)", 400: "rgb(var(--rose-400) / <alpha-value>)" },
        ember: {
          300: "rgb(var(--ember-300) / <alpha-value>)",
          400: "rgb(var(--ember-400) / <alpha-value>)",
          500: "#F97316",
          600: "#EA580C",
        },
        tactical: {
          300: "rgb(var(--tactical-300) / <alpha-value>)",
          400: "rgb(var(--tactical-400) / <alpha-value>)",
          500: "#06B6D4",
          600: "#0891B2",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
