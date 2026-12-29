import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { firstLocale, openInLocale } from "./shared/i18n/i18n";
import { App } from "./app/app";
import { reloadAfterRelease } from "./app/reload-after-release";
import { startTheme } from "./shared/theme/theme";

startTheme();
reloadAfterRelease();

const root = createRoot(document.getElementById("root")!);
void openInLocale(firstLocale()).then(() =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
