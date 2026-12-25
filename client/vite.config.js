import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// /api requests go to the Express server, so the browser sees one address
// and the refresh cookie works without CORS trouble.
// Ports come from client/.env (CLIENT_PORT, API_URL), so several apps can run at once.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss()],
    build: {
      target: "es2022",
      // The CSS minifier drops or reorders `translate` next to `transform`, which moved the helicopter
      // rotor and the Cars menu on the live site. Gzip still keeps the file small.
      cssMinify: false,
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          // Libraries change rarely, so the browser keeps them cached between deploys.
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            if (/react-router|@remix-run/.test(id)) return "router";
            if (/axios/.test(id)) return "axios";
            if (/lucide-react/.test(id)) return "icons";
            if (/react-dom|\/react\/|scheduler/.test(id)) return "react";
          },
        },
      },
    },
    server: {
      port: Number(env.CLIENT_PORT) || 5173,
      strictPort: true,
      proxy: {
        "/api": { target: env.API_URL || "http://localhost:5050", changeOrigin: true, ws: true },
      },
    },
  };
});
