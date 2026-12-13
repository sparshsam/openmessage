import "@fontsource-variable/inter";
import "@fontsource-variable/geist-mono";
import "./styles/tokens.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

try {
  const stored = window.localStorage.getItem("openmessage.theme");
  const preference = stored ? (JSON.parse(stored) as string) : null;
  if (preference === "dark" || preference === "light") {
    document.documentElement.dataset.theme = preference;
  }
} catch {
  // The system preference remains the fallback.
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
