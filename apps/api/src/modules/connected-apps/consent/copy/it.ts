import { clientCopy } from "../client-copy";
import type { AccessCopy } from "./access-copy.types";
import { it as itNames } from "./names/it";

export const it: AccessCopy = {
  names: itNames,
  areas: {
    ...clientCopy.it,
    "team_forms:read": "Moduli del team, le tue risposte e quelle del team che puoi vedere",
    "team_forms:write": "Inviare moduli al team e chiuderli o riaprirli",
    "team_form_answers:write": "Rispondere ai moduli del team che ricevi",
    "staff:write":
      "Invitare e modificare il personale, cambiare responsabili o email, attivare o disattivare account e vedere o passare ad altri il loro lavoro",
    "permissions:write": "Modificare i permessi dei ruoli e dei singoli membri del personale",
    "form_deletion:write":
      "Eliminare definitivamente i moduli dei clienti e del team, con risposte e file",
    "phase_deletion:write":
      "Eliminare definitivamente le fasi dei progetti, i file e le assegnazioni",
    "branding:write": "Modifica il logo dell’agenzia e gestisci le diapositive di accesso",
    "profile_photo:write": "Modifica la tua foto del profilo",
    "content_images:write": "Aggiungi immagini da link alle bozze che puoi modificare",
    "chat_sending:write": "Inviare messaggi al personale e ai clienti",
    "announcements:write": "Inviare annunci al personale o ai clienti, modificarli ed eliminarli",
    "meetings:write":
      "Prenotare e annullare riunioni, rispondere agli inviti e gestire i link di prenotazione",
    "publishing:write": "Pubblicare bozze di contenuti per i clienti",
    "phases:write": "Creare e modificare fasi e assegnazioni dei progetti",
    "form_review:write": "Inviare moduli ai clienti o restituirli per modifiche",
    "inquiry_updates:write":
      "Modificare le richieste e aprire o chiudere la raccolta delle risposte",
    "report_submission:write": "Inviare i tuoi rapporti per la revisione",
    "report_reviews:write": "Esaminare rapporti e attività",
    "profile:write": "Modificare il nome",
    "website:write": "Modificare l’indirizzo del sito dell’agenzia",
    "notifications:write": "Segnare le tue notifiche come lette",
    "messages:write": "Segnare le tue chat con personale e clienti come lette",
    "client_notes:write": "Salvare o cancellare le tue note private sui clienti",
    "projects:write": "Modificare il tuo stato nelle fasi",
    "content:write": "Modificare il tuo stato e creare o modificare bozze di post",
    "forms:write": "Creare o modificare moduli non pubblicati per la revisione interna",
    "inquiries:write": "Creare richieste chiuse",
    "reports:write":
      "Pianificare i tuoi rapporti e modificare le tue attività e risposte di fine giornata",
    "client_notes:read": "Le tue note private sui clienti",
    "content:read": "Contenuti e gruppi di lavoro sui post",
    "forms:read": "Moduli dei clienti e risposte",
    "inquiries:read": "Richieste, potenziali clienti e risposte",
    "reports:read": "Rapporti di attività personali e del team",
    "messages:read": "Messaggi del personale e dei clienti",
    "tracking:read": "Monitoraggio e attività delle app collegate",
    "settings:read": "Impostazioni aziendali",
    "permissions:read": "Ruoli e autorizzazioni",
    "summaries:read": "Conteggio settimanale delle fasi completate",
    "work:read": "Panoramica e fasi assegnate",
    "announcements:read": "Titoli e testi degli annunci",
    "clients:read": "Clienti",
    "projects:read": "Progetti e fasi",
    "meetings:read": "Riunioni",
    "notifications:read": "Le tue notifiche",
    "team_work:read": "A cosa lavora ogni persona del team e cosa è in ritardo",
    "sign_ups:read": "Persone che chiedono di diventare clienti, con nome, email e azienda",
    "clients:write":
      "Aggiungere e modificare clienti, rispondere alle richieste di registrazione, cambiare il personale assegnato e rimuovere le loro persone",
    "project_details:write": "Creare progetti e modificarne i dettagli",
    "work_notes:write": "Scrivere la tua nota sulle fasi e sui post a cui lavori",
    "assigned_inputs:write":
      "Vedere i campi che ti sono stati assegnati nelle fasi e nei post e scrivere il testo o il link",
    "content_management:write":
      "Programmare post, modificare quelli programmati e pubblicati e chiedere l’approvazione dei clienti",
    "form_withdrawal:write": "Ritirare moduli inviati in revisione o già disponibili per i clienti",
    "leads:write":
      "Cambiarne lo stato, aggiungere note, segnarli come letti e trasformarli in clienti",
    "files:read": "Nomi e dettagli di file e cartelle, mai il loro contenuto",
    "files:write":
      "Creare e rinominare cartelle, rinominare e spostare file, condividerli o smettere di condividerli",
    "contracts:read": "Contratti con i tuoi clienti, con testo e firme",
    "contracts:write":
      "Scrivere bozze di contratto, inviarle ai clienti e ritirarle, ma mai firmarle",
    "availability:write": "Cambiare i giorni e gli orari in cui possono prenotarti",
    "chat_management:write":
      "Modificare o eliminare i messaggi inviati, silenziare o riattivare le chat e scegliere se ricevere email per i messaggi non letti",
    "notification_settings:write": "Segnare le notifiche come non lette e scegliere quali ricevere",
    "report_requests:write":
      "Richiedere report, cambiarne o ritirarne i piani, cambiare i revisori, riaprire report e gestire i modelli",
    "staff:read": "Nomi, email, ruoli, reparti, responsabili e stato degli account del personale",
    "company:write":
      "Modificare dati aziendali, fuso orario, colore del marchio e reparti, e rimuovere loghi",
    "help_center:read": "Domande e risposte del Centro assistenza, comprese quelle nascoste",
    "help_center:write":
      "Aggiungere, modificare, nascondere, riordinare ed eliminare le domande del Centro assistenza",
  },
};
