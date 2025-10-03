// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"), // ✅ cleaner alias for imports
    },
  },
  server: {
    port: 8080,      // ✅ dev server port
    open: true,      // ✅ auto-open browser
    host: true,
    strictPort: true      // ✅ allow LAN access
  },
  preview: {
    port: 4173,      // ✅ Vite preview default
    host: true,
  },
});
