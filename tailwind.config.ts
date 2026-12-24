import type { Config } from "tailwindcss";

// Design tokens from design/*.png. See README → "1. Design system".
const brand = {
  50: "#E8F8F0",
  100: "#CFF5E2", // active nav pill, soft chip
  200: "#A3E9C7",
  300: "#6DD7A6",
  400: "#34C285",
  500: "#0FB173",
  600: "#00A86B", // primary button, link, active state
  700: "#008A58",
  800: "#046C46",
  900: "#06513A",
  950: "#062E22",
  DEFAULT: "#00A86B",
};

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}", // class names in constants.ts (technology tiles)
  ],
  theme: {
    extend: {
      colors: {
        brand,
        // Legacy pages use primary-*; keep them on the brand green.
        primary: brand,
        forest: {
          DEFAULT: "#062E22", // dark cards, footer, hero, admin sidebar
          700: "#0A3B2C",
          600: "#0E4A37",
        },
        lime: {
          DEFAULT: "#D7FF3A", // highlight CTA, NEW badge, stat highlight
          dark: "#B8E01F",
        },
        page: "#F3F8F5", // page background
        ink: {
          DEFAULT: "#0B2A20", // headings, body text
          muted: "#5B6B65", // secondary text
          subtle: "#8A9893", // captions, placeholders
        },
        line: "#E3ECE8", // card borders, dividers
        ad: {
          bg: "#FFF4E0",
          border: "#F5B94A",
          text: "#B45309",
        },
        danger: {
          DEFAULT: "#E5484D",
          soft: "#FDECEC",
        },
      },
      fontFamily: {
        // Inter has no Bengali glyphs, so Bangla text falls through to Hind Siliguri.
        sans: [
          "var(--font-inter)",
          "var(--font-bangla)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        bangla: ["var(--font-bangla)", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(6, 46, 34, 0.04)",
        soft: "0 4px 20px -2px rgba(6, 46, 34, 0.06)",
        "soft-lg": "0 10px 30px -5px rgba(6, 46, 34, 0.10)",
      },
      backgroundImage: {
        "hero-forest": "linear-gradient(135deg, #062E22 0%, #0E4A37 100%)",
        "cover-green": "linear-gradient(90deg, #062E22 0%, #00A86B 100%)",
        "ad-card": "linear-gradient(135deg, #FFF8EA 0%, #FDEBC8 100%)",
      },
    },
  },
  plugins: [],
};
export default config;
