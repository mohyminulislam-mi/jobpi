import type { Config } from "tailwindcss";

// Design tokens from design/*.png. See README → "1. Design system".
const brand = {
  50: "#E8F8F0",
  100: "#D1FAE5", // active nav pill, soft chip
  200: "#A3E9C7",
  300: "#6DD7A6",
  400: "#34C285",
  500: "#0FB173",
  600: "#00A86B", // primary button, link, active state
  700: "#008A58",
  800: "#046C46",
  900: "#06513A",
  950: "#052E22",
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
          DEFAULT: "#052E22", // dark cards, footer, hero, admin sidebar
          700: "#0A3B2C",
          600: "#0E4A37",
        },
        lime: {
          DEFAULT: "#D4FF3A", // highlight CTA, NEW badge, stat highlight
          dark: "#B8E01F",
        },
        page: "#F5FAF7", // page background, input fill
        chip: "#EEF7F2", // skill and filter chips
        ink: {
          DEFAULT: "#052E22", // headings, body text
          soft: "#2C4A3F", // nav links, long body text
          muted: "#5B7268", // secondary text
          subtle: "#8A9893", // captions, placeholders
        },
        line: "#E3EEE8", // card borders, dividers
        ad: {
          bg: "#FFF4E0",
          border: "#F5B94A",
          text: "#B45309",
        },
        danger: {
          DEFAULT: "#DC2626",
          soft: "#FEE2E2",
        },
      },
      borderRadius: {
        "2xl": "1.25rem", // cards
        "3xl": "1.75rem", // dark feature cards, CTA band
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
        "hero-forest": "linear-gradient(135deg, #052E22 0%, #0B4A37 100%)",
        "cover-green": "linear-gradient(120deg, #052E22 0%, #00A86B 100%)",
        "ad-card": "linear-gradient(135deg, #FFF8EA 0%, #FDEBC8 100%)",
      },
    },
  },
  plugins: [],
};
export default config;
