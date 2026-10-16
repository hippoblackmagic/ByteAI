import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Dev proxy: /api and /files go to FastAPI, so no CORS setup is needed in development.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:8000", "/files": "http://127.0.0.1:8000" } },
});
