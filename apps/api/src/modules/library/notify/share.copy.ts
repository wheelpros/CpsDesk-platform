import type { Locale } from "@cpsdesk/contracts";

interface ShareCopy {
  subject: (agency: string, count: number) => string;
  heading: (agency: string, count: number) => string;
  body: string;
  open: string;
}

/** Arabic counts: one file, two, a few, many. */
function arabicFiles(count: number): string {
  if (count === 1) return "ملفًا";
  if (count === 2) return "ملفين";
  return count <= 10 ? `${count} ملفات` : `${count} ملفًا`;
}

/** The same sentence for the subject and the heading. */
const both = (sentence: (agency: string, count: number) => string) => ({
  subject: sentence,
  heading: sentence,
});

export const SHARE_COPY: Record<Locale, ShareCopy> = {
  en: {
    ...both((agency, n) => `${agency} shared ${n === 1 ? "a file" : `${n} files`} with you`),
    body: "Sign in to see and download what was shared with your team.",
    open: "Open Documents",
  },
  ar: {
    ...both((agency, n) => `شارك معك ${agency} ${arabicFiles(n)}`),
    body: "سجّل الدخول لعرض وتنزيل ما شورك مع فريقك.",
    open: "فتح المستندات",
  },
  fr: {
    ...both(
      (agency, n) => `${agency} a partagé ${n === 1 ? "un fichier" : `${n} fichiers`} avec vous`,
    ),
    body: "Connectez-vous pour voir et télécharger ce qui a été partagé avec votre équipe.",
    open: "Ouvrir Documents",
  },
  de: {
    ...both(
      (agency, n) => `${agency} hat ${n === 1 ? "eine Datei" : `${n} Dateien`} mit Ihnen geteilt`,
    ),
    body: "Melden Sie sich an, um die mit Ihrem Team geteilten Dateien anzusehen und herunterzuladen.",
    open: "Dokumente öffnen",
  },
  es: {
    ...both(
      (agency, n) => `${agency} ha compartido ${n === 1 ? "un archivo" : `${n} archivos`} contigo`,
    ),
    body: "Inicia sesión para ver y descargar lo que se ha compartido con tu equipo.",
    open: "Abrir Documentos",
  },
  it: {
    ...both((agency, n) => `${agency} ha condiviso ${n === 1 ? "un file" : `${n} file`} con te`),
    body: "Accedi per vedere e scaricare ciò che è stato condiviso con il tuo team.",
    open: "Apri Documenti",
  },
};
