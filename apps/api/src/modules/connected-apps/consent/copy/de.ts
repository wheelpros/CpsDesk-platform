import { clientCopy } from "../client-copy";
import type { AccessCopy } from "./access-copy.types";
import { de as deNames } from "./names/de";

export const de: AccessCopy = {
  names: deNames,
  areas: {
    ...clientCopy.de,
    "team_forms:read": "Teamformulare, Ihre Antworten und die Teamantworten, die Sie sehen können",
    "team_forms:write": "Formulare an das Team senden und schließen oder wieder öffnen",
    "team_form_answers:write": "An Sie gesendete Teamformulare beantworten",
    "staff:write":
      "Mitarbeitende einladen und bearbeiten, Vorgesetzte oder E-Mail-Adressen ändern, Konten aktivieren oder deaktivieren und ihre Zuständigkeiten ansehen oder übergeben",
    "permissions:write": "Berechtigungen für Rollen und einzelne Mitarbeitende ändern",
    "form_deletion:write": "Kunden- und Teamformulare mit Antworten und Dateien endgültig löschen",
    "phase_deletion:write": "Projektphasen mit Dateien und Zuweisungen endgültig löschen",
    "branding:write": "Agenturlogo ändern und Anmeldefolien verwalten",
    "profile_photo:write": "Eigenes Profilfoto ändern",
    "content_images:write": "Bilder über Links zu bearbeitbaren Entwürfen hinzufügen",
    "chat_sending:write": "Nachrichten an Mitarbeitende und Kunden senden",
    "announcements:write":
      "Ankündigungen an Mitarbeitende oder Kunden senden, bearbeiten und löschen",
    "meetings:write": "Termine buchen, beantworten und absagen sowie Buchungslinks verwalten",
    "publishing:write": "Inhaltsentwürfe für Kunden veröffentlichen",
    "phases:write": "Projektphasen und Zuweisungen erstellen und bearbeiten",
    "form_review:write": "Formulare für Kunden freigeben oder zur Korrektur zurückgeben",
    "inquiry_updates:write": "Anfragen bearbeiten und Antworten zulassen oder sperren",
    "report_submission:write": "Eigene Berichte zur Prüfung senden",
    "report_reviews:write": "Berichte und Aktivitäten prüfen",
    "profile:write": "Eigenen Namen ändern",
    "website:write": "Website-Adresse der Agentur ändern",
    "notifications:write": "Eigene Benachrichtigungen als gelesen markieren",
    "messages:write": "Eigene Team- und Kundenchats als gelesen markieren",
    "client_notes:write": "Eigene private Kundennotizen speichern oder löschen",
    "projects:write": "Eigenen Phasenstatus ändern",
    "content:write": "Eigenen Beitragsstatus ändern und Beitragsentwürfe erstellen oder bearbeiten",
    "forms:write": "Unveröffentlichte Formulare zur internen Prüfung erstellen oder bearbeiten",
    "inquiries:write": "Geschlossene Anfragen erstellen",
    "reports:write": "Eigene Berichte planen, Aktivitäten und Tagesabschluss bearbeiten",
    "client_notes:read": "Ihre privaten Kundennotizen",
    "content:read": "Inhalte und Beitragsteams",
    "forms:read": "Kundenformulare und Antworten",
    "inquiries:read": "Anfragen, Interessenten und Antworten",
    "reports:read": "Eigene und teamweite Tätigkeitsberichte",
    "messages:read": "Nachrichten von Mitarbeitenden und Kunden",
    "tracking:read": "Protokoll und Aktivitäten verbundener Apps",
    "settings:read": "Unternehmenseinstellungen",
    "permissions:read": "Rollen und Berechtigungen",
    "summaries:read": "Anzahl abgeschlossener Phasen pro Woche",
    "work:read": "Übersicht und zugewiesene Phasen",
    "announcements:read": "Titel und Inhalte von Ankündigungen",
    "clients:read": "Kunden",
    "projects:read": "Projekte und Phasen",
    "meetings:read": "Termine",
    "notifications:read": "Ihre Benachrichtigungen",
    "team_work:read": "Woran das ganze Team arbeitet und was überfällig ist",
    "sign_ups:read": "Personen, die Kunde werden möchten, mit Name, E-Mail und Firma",
    "clients:write":
      "Kunden hinzufügen und bearbeiten, Registrierungsanfragen beantworten, zuständige Mitarbeitende ändern und Personen entfernen",
    "project_details:write": "Projekte erstellen und ihre Details bearbeiten",
    "work_notes:write": "Eigene Notiz zu Phasen und Beiträgen schreiben, an denen Sie arbeiten",
    "assigned_inputs:write":
      "Ihnen zugewiesene Felder in Phasen und Beiträgen ansehen und den Text oder Link ausfüllen",
    "content_management:write":
      "Beiträge planen, geplante und veröffentlichte bearbeiten und Kunden um Freigabe bitten",
    "form_withdrawal:write":
      "Zur Prüfung gesendete oder für Kunden freigegebene Formulare zurückziehen",
    "leads:write":
      "Status setzen, Notizen hinzufügen, als gelesen markieren und Interessenten zu Kunden machen",
    "files:read": "Namen und Details von Dateien und Ordnern, nie deren Inhalt",
    "files:write":
      "Ordner erstellen und umbenennen, Dateien umbenennen, verschieben und teilen oder das Teilen beenden",
    "contracts:read": "Verträge mit Ihren Kunden, mit Text und Unterschriften",
    "contracts:write":
      "Vertragsentwürfe schreiben, an Kunden senden und zurückziehen, aber nie unterschreiben",
    "availability:write": "Tage und Zeiten ändern, zu denen Sie gebucht werden können",
    "chat_management:write":
      "Eigene Nachrichten bearbeiten oder löschen, Chats stummschalten oder wieder einschalten und festlegen, ob Sie per E-Mail an ungelesene Nachrichten erinnert werden",
    "notification_settings:write":
      "Benachrichtigungen als ungelesen markieren und wählen, welche Sie erhalten",
    "report_requests:write":
      "Berichte anfordern, Pläne ändern oder zurückziehen, Prüfende ändern, Berichte wieder öffnen und Vorlagen verwalten",
    "staff:read":
      "Namen, E-Mails, Rollen, Abteilungen, Vorgesetzte und Kontostatus der Mitarbeitenden",
    "company:write":
      "Firmendaten, Zeitzone, Markenfarbe und Abteilungen ändern und Logos entfernen",
    "help_center:read": "Fragen und Antworten im Hilfe-Center, auch ausgeblendete",
    "help_center:write":
      "Fragen im Hilfe-Center hinzufügen, bearbeiten, ausblenden, sortieren und löschen",
  },
};
