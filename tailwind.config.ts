import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      spacing: {
        '4.5': '1.125rem',
      },
      colors: {
        // Design system tokens
        canvas: "#f6f8fb",
        surface: "#ffffff",
        "surface-soft": "#eaf2ff",
        "surface-muted": "#e9f8ef",
        'piutang-text': '#b45309',
        'piutang-bg': '#fef3c7',
        'alert-text': '#dc2626',
        'alert-bg': '#fee2e2',
        outline: "#dbe4f0",
        primary: {
          DEFAULT: "#2563eb",
          strong: "#1d4ed8",
          soft: "#eaf2ff",
        },
        success: {
          DEFAULT: "#16a34a",
          soft: "#e9f8ef",
        },
        piutang: {
          text: "#b45309",
          bg: "#fef3c7",
        },
        alert: {
          text: "#dc2626",
          bg: "#fee2e2",
        },
        "text-base": "#172033",
      },

      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["DM Mono", "monospace"],
      },
      borderRadius: {
        card: "12px",
        panel: "16px",
        pill: "999px",
      },
      boxShadow: {
        card: "0 4px 24px rgba(15, 23, 42, 0.07)",
        panel: "0 8px 32px rgba(15, 23, 42, 0.10)",
        support: "0 8px 32px rgba(37, 99, 235, 0.15)",
      },
    },
  },
  plugins: [],
};

export default config;