/* The English strings, in one file per area of the app. */
import { mergeAreas } from "../merge-areas";
import common from "./common.json" with { type: "json" };
import auth from "./auth.json" with { type: "json" };
import authTwoStep from "./auth-two-step.json" with { type: "json" };
import clients from "./clients.json" with { type: "json" };
import clientProfile from "./client-profile.json" with { type: "json" };
import profile from "./profile.json" with { type: "json" };
import companySettings from "./company-settings.json" with { type: "json" };
import settings from "./settings.json" with { type: "json" };
import settingsStaff from "./settings-staff.json" with { type: "json" };
import settingsStaffChanges from "./settings-staff-changes.json" with { type: "json" };
import settingsPermissions from "./settings-permissions.json" with { type: "json" };
import connectedApps from "./connected-apps.json" with { type: "json" };
import gateway from "./gateway.json" with { type: "json" };
import dashboard from "./dashboard.json" with { type: "json" };
import estimates from "./estimates.json" with { type: "json" };
import workTeam from "./work-team.json" with { type: "json" };
import workInputs from "./work-inputs.json" with { type: "json" };
import approvals from "./approvals.json" with { type: "json" };
import workForm from "./work-form.json" with { type: "json" };
import projects from "./projects.json" with { type: "json" };
import projectsForm from "./projects-form.json" with { type: "json" };
import projectsPhases from "./projects-phases.json" with { type: "json" };
import meetings from "./meetings.json" with { type: "json" };
import meetingsForms from "./meetings-forms.json" with { type: "json" };
import meetingsBooking from "./meetings-booking.json" with { type: "json" };
import files from "./files.json" with { type: "json" };
import filesFolders from "./files-folders.json" with { type: "json" };
import filesSharing from "./files-sharing.json" with { type: "json" };
import documents from "./documents.json" with { type: "json" };
import contracts from "./contracts.json" with { type: "json" };
import contractsForm from "./contracts-form.json" with { type: "json" };
import contractsPage from "./contracts-page.json" with { type: "json" };
import contractsPaper from "./contracts-paper.json" with { type: "json" };
import contractsHints from "./contracts-hints.json" with { type: "json" };
import contractsWording from "./contracts-wording.json" with { type: "json" };
import helpCenter from "./help-center.json" with { type: "json" };
import teamForms from "./team-forms.json" with { type: "json" };
import forms from "./forms.json" with { type: "json" };
import formsDetails from "./forms-details.json" with { type: "json" };
import formsBuilder from "./forms-builder.json" with { type: "json" };
import formsAnswer from "./forms-answer.json" with { type: "json" };
import content from "./content.json" with { type: "json" };
import contentForm from "./content-form.json" with { type: "json" };
import contentDetails from "./content-details.json" with { type: "json" };
import messages from "./messages.json" with { type: "json" };
import inquiries from "./inquiries.json" with { type: "json" };
import inquiriesLeads from "./inquiries-leads.json" with { type: "json" };
import inquiriesBuilder from "./inquiries-builder.json" with { type: "json" };
import inquiriesAnswer from "./inquiries-answer.json" with { type: "json" };
import notifications from "./notifications.json" with { type: "json" };
import announcements from "./announcements.json" with { type: "json" };
import tracking from "./tracking.json" with { type: "json" };
import trackingSentences from "./tracking-sentences.json" with { type: "json" };
import reports from "./reports.json" with { type: "json" };
import reportsForm from "./reports-form.json" with { type: "json" };
import reportsDetails from "./reports-details.json" with { type: "json" };
import sessionRecording from "./session-recording.json" with { type: "json" };
import demo from "./demo.json" with { type: "json" };

export default mergeAreas(
  common,
  auth,
  authTwoStep,
  clients,
  clientProfile,
  profile,
  companySettings,
  settings,
  settingsStaff,
  settingsStaffChanges,
  settingsPermissions,
  connectedApps,
  gateway,
  dashboard,
  estimates,
  workTeam,
  workInputs,
  approvals,
  workForm,
  projects,
  projectsForm,
  projectsPhases,
  meetings,
  meetingsForms,
  meetingsBooking,
  files,
  filesFolders,
  filesSharing,
  documents,
  contracts,
  contractsForm,
  contractsPage,
  contractsPaper,
  contractsHints,
  contractsWording,
  helpCenter,
  teamForms,
  forms,
  formsDetails,
  formsBuilder,
  formsAnswer,
  content,
  contentForm,
  contentDetails,
  messages,
  inquiries,
  inquiriesLeads,
  inquiriesBuilder,
  inquiriesAnswer,
  notifications,
  announcements,
  tracking,
  trackingSentences,
  reports,
  reportsForm,
  reportsDetails,
  sessionRecording,
  demo,
);
