import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

// Starts React and draws the Sanket app into the page.
function startApp() {
  const rootElement = document.getElementById("root");
  createRoot(rootElement).render(<App />);
}

startApp();
