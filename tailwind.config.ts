import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./screens/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // DM Sans is the brand typeface everywhere (same as the client site)
        sans: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        heading: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        dm: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        // Seven-colour band from the MoodScale logo
        spectrum:
          "linear-gradient(90deg,#8d65ea 0% 14.28%,#36b3fd 14.28% 28.56%,#08acb5 28.56% 42.84%,#00bf63 42.84% 57.12%,#ffde59 57.12% 71.4%,#ffbd59 71.4% 85.68%,#ff3131 85.68%)",
      },
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        // "navy" is the historical name of the primary brand colour: now brand teal
        navy: {
          DEFAULT: "#177d80",
          dark: "#11696c",
          mid: "#19878b",
        },
        // Teal brand scale built around v2-teal (#177d80); 600 = v2-teal, 700 = v2-teal-dark
        brand: {
          50: "#eff8f6",
          100: "#dcefeb",
          200: "#bce0da",
          300: "#8ec9c3",
          400: "#4faaa9",
          500: "#19878b",
          600: "#177d80",
          700: "#11696c",
          800: "#135557",
          900: "#154548",
          950: "#0b2b2d",
        },
        // Spectrum colours from the MoodScale logo
        sp: {
          violet: "#8d65ea",
          blue: "#36b3fd",
          teal: "#08acb5",
          green: "#00bf63",
          yellow: "#ffde59",
          orange: "#ffbd59",
          red: "#ff3131",
        },
        // v2 landing page ("The colour of you")
        v2: {
          teal: "#177d80",
          "teal-dark": "#11696c",
          accent: "#19878b",
          deep: "#253b3d",
          forest: "#163f3a",
          ink: "#222a32",
          muted: "#66727c",
          soft: "#82908a",
          line: "#e4e9e6",
          paper: "#fdfefd",
          mint: "#eff8f5",
          aqua: "#eff8f7",
          cream: "#fff8e9",
          lilac: "#f4f0fb",
          sky: "#edf7fd",
          sage: "#eef8f1",
        },
        ms: {
          navy: "rgb(var(--ms-navy-rgb) / <alpha-value>)",
          "navy-dark": "rgb(var(--ms-navy-dark-rgb) / <alpha-value>)",
          mid: "rgb(var(--ms-mid-rgb) / <alpha-value>)",
          soft: "rgb(var(--ms-soft-rgb) / <alpha-value>)",
          sky: "rgb(var(--ms-sky-rgb) / <alpha-value>)",
          "sky-soft": "rgb(var(--ms-sky-soft-rgb) / <alpha-value>)",
          emerald: "rgb(var(--ms-emerald-rgb) / <alpha-value>)",
          "emerald-soft": "rgb(var(--ms-emerald-soft-rgb) / <alpha-value>)",
          amber: "rgb(var(--ms-amber-rgb) / <alpha-value>)",
          "amber-soft": "rgb(var(--ms-amber-soft-rgb) / <alpha-value>)",
          ink: "rgb(var(--ms-ink-rgb) / <alpha-value>)",
          ink2: "rgb(var(--ms-ink2-rgb) / <alpha-value>)",
          ink3: "rgb(var(--ms-ink3-rgb) / <alpha-value>)",
          line: "rgb(var(--ms-line-rgb) / <alpha-value>)",
          "line-strong": "rgb(var(--ms-line-strong-rgb) / <alpha-value>)",
          tint: "rgb(var(--ms-tint-rgb) / <alpha-value>)",
          bg: "rgb(var(--ms-bg-rgb) / <alpha-value>)",
          card: "rgb(var(--ms-card-rgb) / <alpha-value>)",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,0.04), 0 6px 20px rgba(16,24,40,0.05)",
        lift: "0 10px 30px rgba(16,24,40,0.10)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
