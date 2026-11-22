import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import "./app/i18n";
import { App } from "./app/app";
import { startTheme } from "./app/theme";

startTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
