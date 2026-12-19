import { clientCopy } from "../client-copy";
import type { AccessCopy } from "./access-copy.types";

export const fr: AccessCopy = {
  actions: "Choisissez les actions autorisées",
  changes:
    "L’application lit votre nom, votre entreprise et les accès approuvés. Vérifiez le résumé et confirmez chaque modification dans la conversation. Le marquage comme lu est immédiat.",
  choose: "Choisissez ce qu’elle peut consulter",
  limit: "Elle ne voit que ce que vous pouvez voir. Décochez ce que vous ne voulez pas partager.",
  areas: {
    ...clientCopy.fr,
    "team_forms:read":
      "Formulaires internes, vos réponses et celles de l’équipe que vous pouvez consulter",
    "team_forms:write": "Envoyer des formulaires internes, les fermer ou les rouvrir",
    "team_form_answers:write": "Répondre aux formulaires internes qui vous sont envoyés",
    "staff:write":
      "Inviter et modifier le personnel, changer les responsables, activer ou désactiver les comptes",
    "permissions:write": "Modifier les autorisations des rôles et des membres du personnel",
    "phase_deletion:write":
      "Supprimer définitivement des phases de projet, leurs fichiers et leurs affectations",
    "branding:write": "Modifier le logo de l’agence et gérer les diapositives de connexion",
    "profile_photo:write": "Modifier votre photo de profil",
    "content_images:write":
      "Ajouter des images à partir de liens aux brouillons que vous pouvez modifier",
    "chat_sending:write": "Envoyer des messages aux collègues et aux clients",
    "announcements:write": "Envoyer des annonces au personnel ou aux clients",
    "meetings:write":
      "Planifier et annuler des réunions, répondre aux invitations et gérer les liens de réservation",
    "publishing:write": "Publier des brouillons de contenu pour les clients",
    "phases:write": "Créer et modifier les phases des projets et les affectations",
    "form_review:write": "Transmettre les formulaires aux clients ou demander des modifications",
    "inquiry_updates:write": "Modifier les demandes et ouvrir ou fermer les réponses",
    "report_submission:write": "Envoyer vos rapports pour examen",
    "report_reviews:write": "Évaluer les rapports et leurs activités",
    "profile:write": "Modifier votre nom, votre téléphone et votre numéro WhatsApp",
    "website:write": "Modifier l’adresse du site de l’agence",
    "notifications:write": "Marquer vos notifications comme lues",
    "messages:write": "Marquer vos discussions avec le personnel et les clients comme lues",
    "client_notes:write": "Enregistrer ou effacer vos notes privées sur les clients",
    "projects:write": "Modifier votre avancement dans une phase",
    "content:write": "Modifier votre avancement et créer ou modifier des brouillons de publication",
    "forms:write": "Créer ou modifier des formulaires non publiés pour validation interne",
    "inquiries:write": "Créer des demandes fermées",
    "reports:write":
      "Planifier vos rapports et modifier vos activités et réponses de fin de journée",
    "client_notes:read": "Vos notes privées sur les clients",
    "content:read": "Contenus et équipes de publication",
    "forms:read": "Formulaires clients et réponses",
    "inquiries:read": "Demandes, prospects et réponses",
    "reports:read": "Rapports d’activité personnels et d’équipe",
    "messages:read": "Messages du personnel et des clients",
    "tracking:read": "Suivi et activité des applications connectées",
    "settings:read": "Paramètres de l’entreprise",
    "permissions:read": "Rôles et autorisations",
    "summaries:read": "Nombre de phases terminées par semaine",
    "work:read": "Tableau de bord et phases attribuées",
    "announcements:read": "Titres et textes des annonces",
    "clients:read": "Clients",
    "projects:read": "Projets et phases",
    "meetings:read": "Réunions",
    "notifications:read": "Vos notifications",
  },
};
