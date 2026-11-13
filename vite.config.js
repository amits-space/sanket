import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite setup: serve the React app and turn JSX into JavaScript.
export default defineConfig({
  plugins: [react()],
});
