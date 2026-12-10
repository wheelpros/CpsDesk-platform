import type { LeadStatus, Locale } from "@cpsdesk/contracts";

export interface SheetLabels {
  sheet: string;
  fixed: string[];
  removed: string;
  status: Record<LeadStatus, string>;
}

export const LEAD_SHEET_LABELS: Record<Locale, SheetLabels> = {
  en: {
    sheet: "Leads",
    fixed: ["Name", "Email", "Phone", "Status", "Submitted"],
    removed: "Removed questions",
    status: { new: "New", contacted: "Contacted", client: "Client", archived: "Archived" },
  },
  ar: {
    sheet: "العملاء المحتملون",
    fixed: ["الاسم", "البريد الإلكتروني", "الهاتف", "الحالة", "تاريخ الإرسال"],
    removed: "أسئلة محذوفة",
    status: { new: "جديد", contacted: "تم التواصل", client: "عميل", archived: "مؤرشف" },
  },
  fr: {
    sheet: "Prospects",
    fixed: ["Nom", "E-mail", "Téléphone", "Statut", "Envoyé le"],
    removed: "Questions supprimées",
    status: { new: "Nouveau", contacted: "Contacté", client: "Client", archived: "Archivé" },
  },
  de: {
    sheet: "Leads",
    fixed: ["Name", "E-Mail", "Telefon", "Status", "Gesendet"],
    removed: "Entfernte Fragen",
    status: { new: "Neu", contacted: "Kontaktiert", client: "Kunde", archived: "Archiviert" },
  },
  es: {
    sheet: "Contactos potenciales",
    fixed: ["Nombre", "Correo electrónico", "Teléfono", "Estado", "Enviado"],
    removed: "Preguntas eliminadas",
    status: { new: "Nuevo", contacted: "Contactado", client: "Cliente", archived: "Archivado" },
  },
  it: {
    sheet: "Contatti",
    fixed: ["Nome", "Email", "Telefono", "Stato", "Inviato"],
    removed: "Domande rimosse",
    status: { new: "Nuovo", contacted: "Contattato", client: "Cliente", archived: "Archiviato" },
  },
};
