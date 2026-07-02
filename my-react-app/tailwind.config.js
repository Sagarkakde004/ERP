/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#1a3c5e", light: "#2563a8", dark: "#132d46" },
        accent: { DEFAULT: "#f59e0b", light: "#fcd34d", dark: "#b45309" },
        success: { DEFAULT: "#16a34a", light: "#dcfce7", dark: "#15803d" },
        danger: { DEFAULT: "#dc2626", light: "#fee2e2", dark: "#b91c1c" },
        warning: { DEFAULT: "#d97706", light: "#fef3c7", dark: "#b45309" },
        info: { DEFAULT: "#0284c7", light: "#dbeafe", dark: "#0369a1" },
        surface: { DEFAULT: "#ffffff", 2: "#f8fafc" },
        bg: "#f0f4f8",
        border: { DEFAULT: "#e2e8f0", 2: "#cbd5e1" },
        text: { DEFAULT: "#1e293b", 2: "#64748b", 3: "#94a3b8" },
      },
      fontFamily: {
        sans: ['"Segoe UI"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)",
        "card-md": "0 4px 6px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.05)",
      },
      borderRadius: {
        card: "12px",
      },
    },
  },
  plugins: [],
};
