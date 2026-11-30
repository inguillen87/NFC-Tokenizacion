import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config: Config = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: [
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: "#020617",
          card: "#0f172a",
          border: "#1e293b",
          cyan: "#06b6d4",
          blue: "#3b82f6"
        }
      }
    }
  },
  plugins: [
    // @product/ui is shared with the Tailwind 4 web app. Teach this Tailwind 3
    // build the few v4 names it uses so shared components render the same here.
    plugin(({ addUtilities, matchUtilities, theme }) => {
      const sibling = "& > :not([hidden]) ~ :not([hidden])";
      matchUtilities(
        {
          "v3-space-y": (value) => ({ [sibling]: { marginTop: value } }),
          "v3-space-x": (value) => ({ [sibling]: { marginLeft: value } }),
        },
        { values: theme("spacing") },
      );
      addUtilities({
        ".shadow-xs": { boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)" },
        ".outline-hidden": { outline: "2px solid transparent", outlineOffset: "2px" },
        ".translate-none": { translate: "none" },
      });
    }),
  ]
};

export default config;
