import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/unbounded/500.css";
import "@fontsource/rajdhani/latin-500.css";
import "@fontsource/rajdhani/latin-600.css";
import "@fontsource/fira-code/latin-400.css";
import "@fontsource/fira-code/cyrillic-400.css";
import "@fontsource/fira-code/latin-500.css";
import "@fontsource/fira-code/cyrillic-500.css";
import App from "./App.jsx";
import "./styles/base.css";
import "./styles/apps.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
