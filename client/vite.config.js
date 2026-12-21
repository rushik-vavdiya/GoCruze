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
    server: {
      port: Number(env.CLIENT_PORT) || 5180,
      strictPort: true,
      proxy: {
        "/api": { target: env.API_URL || "http://localhost:5050", changeOrigin: true },
      },
    },
  };
});
