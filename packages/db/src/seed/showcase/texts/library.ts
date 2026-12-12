import type { DemoText } from "../../demo-text-type";

/** The showcase Files library: folders and the names its files show. */
export const libraryTexts = {
  brandFolder: {
    ar: "ملفات الهوية",
    en: "Brand files",
    fr: "Fichiers de marque",
    de: "Markendateien",
    es: "Archivos de marca",
    it: "File del marchio",
  },
  reportsFolder: {
    ar: "التقارير الشهرية",
    en: "Monthly reports",
    fr: "Rapports mensuels",
    de: "Monatsberichte",
    es: "Informes mensuales",
    it: "Report mensili",
  },
  logoSheet: {
    ar: "لوحة-الشعار.png",
    en: "logo-sheet.png",
    fr: "planche-logo.png",
    de: "logo-uebersicht.png",
    es: "hoja-de-logotipo.png",
    it: "tavola-logo.png",
  },
  palette: {
    ar: "لوحة-الألوان.png",
    en: "colour-palette.png",
    fr: "palette-couleurs.png",
    de: "farbpalette.png",
    es: "paleta-de-colores.png",
    it: "palette-colori.png",
  },
  report: {
    ar: "تقرير-الأداء.pdf",
    en: "performance-report.pdf",
    fr: "rapport-performance.pdf",
    de: "leistungsbericht.pdf",
    es: "informe-de-rendimiento.pdf",
    it: "report-prestazioni.pdf",
  },
  moodboard: {
    ar: "لوحة-الإلهام.png",
    en: "moodboard.png",
    fr: "planche-tendance.png",
    de: "moodboard.png",
    es: "panel-de-inspiracion.png",
    it: "moodboard.png",
  },
} satisfies Record<string, DemoText>;
