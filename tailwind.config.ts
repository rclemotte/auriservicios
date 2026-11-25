import type { Config } from "tailwindcss";

// Paleta AuriServicios: azul profundo y oro (inspirado en la filigrana luqueña).
// Inspirada en la ciudad, sin nada oficial de la Municipalidad.
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        marca: { DEFAULT: "#1E3A6E", dark: "#142850", 50: "#EDEFF4", 100: "#D9DEEA", 200: "#B3BED5" },
        obra: { DEFAULT: "#D4A537", dark: "#9A7520", 50: "#FBF0DC" },
        tinta: { DEFAULT: "#1A2238", suave: "#5C6475", tenue: "#8A949B" },
        crema: "#F7F6F1",
        linea: "#E6E3D8",
        wa: "#25D366",
      },
      fontFamily: {
        display: ['"Baloo 2"', "system-ui", "sans-serif"],
        sans: ["Nunito", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      borderRadius: { "4xl": "2rem" },
      boxShadow: {
        suave: "0 1px 2px rgba(24,34,53,0.04), 0 6px 20px -8px rgba(30,58,110,0.18)",
        flotante: "0 10px 30px -10px rgba(24,34,53,0.35)",
      },
      backgroundImage: {
        sol: "linear-gradient(135deg, #E6BE55 0%, #C9982D 100%)",
        oscuro: "linear-gradient(140deg, #142850 0%, #1E3A6E 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
