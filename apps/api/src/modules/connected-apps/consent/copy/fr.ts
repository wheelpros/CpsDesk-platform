import { clientCopy } from "../client-copy";
import type { AccessCopy } from "./access-copy.types";
import { fr as frNames } from "./names/fr";

export const fr: AccessCopy = {
  names: frNames,
  areas: {
    ...clientCopy.fr,
    "team_forms:read":
      "Formulaires internes, vos réponses et celles de l’équipe que vous pouvez consulter",
    "team_forms:write": "Envoyer des formulaires internes, les fermer ou les rouvrir",
    "team_form_answers:write": "Répondre aux formulaires internes qui vous sont envoyés",
    "staff:write":
      "Inviter et modifier le personnel, changer les responsables ou les adresses e-mail, activer ou désactiver les comptes, et voir ou transférer leur travail",
    "permissions:write": "Modifier les autorisations des rôles et des membres du personnel",
    "form_deletion:write":
      "Supprimer définitivement des formulaires clients et internes, avec leurs réponses et fichiers",
    "phase_deletion:write":
      "Supprimer définitivement des phases de projet, leurs fichiers et leurs affectations",
    "branding:write": "Modifier le logo de l’agence et gérer les diapositives de connexion",
    "profile_photo:write": "Modifier votre photo de profil",
    "content_images:write":
      "Ajouter des images à partir de liens aux brouillons que vous pouvez modifier",
    "chat_sending:write": "Envoyer des messages aux collègues et aux clients",
    "announcements:write":
      "Envoyer des annonces au personnel ou aux clients, les modifier et les supprimer",
    "meetings:write":
      "Planifier et annuler des réunions, répondre aux invitations et gérer les liens de réservation",
    "publishing:write": "Publier des brouillons de contenu pour les clients",
    "phases:write": "Créer et modifier les phases des projets et les affectations",
    "form_review:write": "Transmettre les formulaires aux clients ou demander des modifications",
    "inquiry_updates:write": "Modifier les demandes et ouvrir ou fermer les réponses",
    "report_submission:write": "Envoyer vos rapports pour examen",
    "report_reviews:write": "Évaluer les rapports et leurs activités",
    "profile:write": "Modifier votre nom",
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
    "team_work:read": "Ce sur quoi travaille chaque membre de l’équipe et ce qui est en retard",
    "sign_ups:read":
      "Les personnes qui demandent à devenir clientes, avec leur nom, e-mail et entreprise",
    "clients:write":
      "Ajouter et modifier des clients, répondre aux demandes d’inscription, changer le personnel affecté et retirer leurs membres",
    "project_details:write": "Créer des projets et modifier leurs détails",
    "work_notes:write":
      "Écrire votre note sur les phases et publications auxquelles vous participez",
    "assigned_inputs:write":
      "Voir les champs qui vous sont attribués dans les phases et publications, et rédiger le texte ou le lien",
    "content_management:write":
      "Planifier des publications, modifier celles planifiées ou publiées et demander la validation des clients",
    "form_withdrawal:write":
      "Retirer des formulaires envoyés en relecture ou déjà disponibles pour les clients",
    "leads:write":
      "Changer leur statut, ajouter des notes, les marquer comme lus et en faire des clients",
    "files:read": "Noms et détails des fichiers et dossiers, jamais leur contenu",
    "files:write":
      "Créer et renommer des dossiers, renommer et déplacer des fichiers, les partager ou cesser de les partager",
    "contracts:read": "Contrats avec vos clients, avec leur texte et leurs signatures",
    "contracts:write":
      "Rédiger des brouillons de contrat, les envoyer aux clients et les reprendre, sans jamais les signer",
    "availability:write": "Modifier les jours et heures où l’on peut réserver avec vous",
    "chat_management:write":
      "Modifier ou supprimer vos messages, mettre des discussions en sourdine ou les réactiver, et choisir de recevoir ou non des e-mails pour les messages non lus",
    "notification_settings:write":
      "Marquer des notifications comme non lues et choisir celles que vous recevez",
    "report_requests:write":
      "Demander des rapports, modifier ou retirer leurs plans, changer les relecteurs, rouvrir des rapports et gérer les modèles",
    "staff:read": "Noms, e-mails, rôles, services, responsables et état des comptes du personnel",
    "company:write":
      "Modifier les informations de l’entreprise, le fuseau horaire, la couleur de marque et les services, et retirer des logos",
    "help_center:read": "Questions et réponses du Centre d’aide, y compris celles masquées",
    "help_center:write":
      "Ajouter, modifier, masquer, réordonner et supprimer les questions du Centre d’aide",
  },
};
