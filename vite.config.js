import { execSync } from "node:child_process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Reads the short git commit hash at build time, falling back to "unknown".
function getGitCommitHash() {
  try {
    return execSync("git rev-parse --short HEAD").toString().trim() || "unknown";
  } catch {
    return "unknown";
  }
}

// Vite setup: serve React, bundle the app, and generate the PWA manifest and service worker.
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(getGitCommitHash()),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      devOptions: {
        enabled: false,
      },
      manifest: {
        name: "Sanket",
        short_name: "Sanket",
        description: "Hands-free head pointer for laptop and phone",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#111111",
        theme_color: "#111111",
        icons: [
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,ico,webmanifest}"],
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.href.startsWith(
                "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/"
              ) ||
              url.href.startsWith(
                "https://storage.googleapis.com/mediapipe-models/"
              ),
            handler: "CacheFirst",
            options: {
              cacheName: "mediapipe-assets",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
});
