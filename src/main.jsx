import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.jsx";
import "./index.css";

// Registers the PWA service worker so updates apply on the next visit without pop-ups.
const updateSW = registerSW({
  onNeedRefresh() {
    updateSW(false);
  },
});

// Starts React and draws the Sanket app into the page.
function startApp() {
  const rootElement = document.getElementById("root");
  createRoot(rootElement).render(<App />);
}

startApp();
