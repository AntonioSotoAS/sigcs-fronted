import fs from "fs"
import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { VitePWA } from "vite-plugin-pwa"

// HTTPS opcional para la red interna: si existen certs/cert.pem y certs/key.pem se usan.
// Sin HTTPS (o localhost) el navegador NO permite instalar la app ni registrar el service worker.
const certDir = path.resolve(import.meta.dirname, "certs")
const https =
  fs.existsSync(path.join(certDir, "cert.pem")) && fs.existsSync(path.join(certDir, "key.pem"))
    ? { cert: fs.readFileSync(path.join(certDir, "cert.pem")), key: fs.readFileSync(path.join(certDir, "key.pem")) }
    : undefined

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "favicon.png", "apple-touch-icon.png", "pwa-maskable-512x512.png"],
      manifest: {
        id: "/",
        name: "SIGCS · Sistema de Gestión de Calidad",
        short_name: "SIGCS",
        description: "Sistema de Gestión de Calidad de la Corte Superior de Justicia del Santa: documentación, procedimientos, requerimientos y firma digital.",
        lang: "es-PE",
        dir: "ltr",
        theme_color: "#a71100",
        background_color: "#ffffff",
        display: "standalone",
        display_override: ["window-controls-overlay", "standalone"],
        orientation: "any",
        start_url: "/inicio",
        scope: "/",
        categories: ["productivity", "business"],
        icons: [
          { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/pwa-maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
          { name: "Nueva solicitud", short_name: "Nueva", url: "/inicio/solicitudes/nueva", icons: [{ src: "/pwa-192x192.png", sizes: "192x192" }] },
          { name: "Requerimientos", url: "/inicio/solicitudes/requerimientos", icons: [{ src: "/pwa-192x192.png", sizes: "192x192" }] },
          { name: "Procedimientos", url: "/inicio/procesos", icons: [{ src: "/pwa-192x192.png", sizes: "192x192" }] },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2}"],
        navigateFallback: "/index.html",
        // La API y los archivos del backend no se guardan en caché
        navigateFallbackDenylist: [/^\/api/, /^\/media/],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        cleanupOutdatedCaches: true,
      },
      // Permite probar la instalación también con «npm run dev»
      devOptions: { enabled: true, type: "module" },
    }),
  ],

  server: {
    host: "0.0.0.0",
    port: 5173,
    https,
  },

  preview: {
    host: "0.0.0.0",
    port: 4173,
    https,
  },

  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
})
