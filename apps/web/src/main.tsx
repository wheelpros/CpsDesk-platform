import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import "./shared/i18n/i18n";
import { App } from "./app/app";
import { startTheme } from "./shared/theme/theme";

startTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
