/** @type {import('tailwindcss').Config} */
module.exports = {
  // Only the landing hero uses Tailwind. Scanning just these files keeps the
  // generated utilities from touching the /app pages (styled by app.css).
  content: ['./components/landing/**/*.{ts,tsx}'],
  theme: { extend: {} },
  // The landing applies its own scoped reset (landing.css); a global preflight
  // would restyle the treasury app after client-side navigation.
  corePlugins: { preflight: false },
  plugins: [],
};
