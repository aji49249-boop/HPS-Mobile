import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#d9e6ff",
          500: "#2f5fdc",
          600: "#1f49c4",
          700: "#1a3a9c",
          900: "#0f1f54",
        },
      },
    },
  },
  plugins: [],
};
export default config;
