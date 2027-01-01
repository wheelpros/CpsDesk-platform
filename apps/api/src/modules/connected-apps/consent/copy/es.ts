import { clientCopy } from "../client-copy";
import type { AccessCopy } from "./access-copy.types";
import { es as esNames } from "./names/es";

export const es: AccessCopy = {
  names: esNames,
  areas: {
    ...clientCopy.es,
    "team_forms:read": "Formularios internos, tus respuestas y las del equipo que puedes ver",
    "team_forms:write": "Enviar formularios internos y cerrarlos o reabrirlos",
    "team_form_answers:write": "Responder a los formularios internos que recibes",
    "staff:write":
      "Invitar y editar al personal, cambiar responsables o correos, activar o desactivar cuentas, y ver o traspasar lo que tienen a su cargo",
    "permissions:write": "Cambiar permisos de roles y de miembros del personal",
    "form_deletion:write":
      "Eliminar permanentemente formularios de clientes e internos, con sus respuestas y archivos",
    "phase_deletion:write":
      "Eliminar permanentemente fases de proyectos, sus archivos y asignaciones",
    "branding:write":
      "Cambiar el logotipo de la agencia y gestionar las diapositivas de inicio de sesión",
    "profile_photo:write": "Cambiar tu foto de perfil",
    "content_images:write": "Añadir imágenes de enlaces a borradores que puedes editar",
    "chat_sending:write": "Enviar mensajes al personal y a clientes",
    "announcements:write": "Enviar anuncios al personal o a clientes, y editarlos o eliminarlos",
    "meetings:write": "Programar, responder y cancelar reuniones y gestionar enlaces de reserva",
    "publishing:write": "Publicar borradores de contenido para clientes",
    "phases:write": "Crear y editar fases y asignaciones de proyectos",
    "form_review:write": "Enviar formularios a clientes o devolverlos para su corrección",
    "inquiry_updates:write": "Editar consultas y abrir o cerrar la recepción de respuestas",
    "report_submission:write": "Enviar tus informes para revisión",
    "report_reviews:write": "Revisar informes y sus actividades",
    "profile:write": "Editar tu nombre",
    "website:write": "Cambiar la dirección web de la agencia",
    "notifications:write": "Marcar tus notificaciones como leídas",
    "messages:write": "Marcar tus chats con el equipo y los clientes como leídos",
    "client_notes:write": "Guardar o borrar tus notas privadas sobre clientes",
    "projects:write": "Cambiar tu estado en las fases",
    "content:write": "Cambiar tu estado y crear o editar borradores de publicaciones",
    "forms:write": "Crear o editar formularios sin publicar para revisión interna",
    "inquiries:write": "Crear consultas cerradas",
    "reports:write": "Planificar tus informes y editar tus actividades y respuestas de fin de día",
    "client_notes:read": "Tus notas privadas de clientes",
    "content:read": "Contenido y equipos de publicaciones",
    "forms:read": "Formularios de clientes y respuestas",
    "inquiries:read": "Consultas, clientes potenciales y respuestas",
    "reports:read": "Informes de actividad propios y del equipo",
    "messages:read": "Mensajes del personal y de clientes",
    "tracking:read": "Seguimiento y actividad de aplicaciones conectadas",
    "settings:read": "Configuración de la empresa",
    "permissions:read": "Roles y permisos",
    "summaries:read": "Fases completadas por semana",
    "work:read": "Panel y fases asignadas",
    "announcements:read": "Títulos y mensajes de los anuncios",
    "clients:read": "Clientes",
    "projects:read": "Proyectos y fases",
    "meetings:read": "Reuniones",
    "notifications:read": "Tus notificaciones",
    "team_work:read": "En qué trabaja cada persona del equipo y qué está atrasado",
    "sign_ups:read": "Personas que piden ser clientes, con su nombre, correo y empresa",
    "clients:write":
      "Añadir y editar clientes, responder solicitudes de registro, cambiar su personal asignado y quitar a sus personas",
    "project_details:write": "Crear proyectos y editar sus detalles",
    "work_notes:write": "Escribir tu nota en las fases y publicaciones en las que trabajas",
    "assigned_inputs:write":
      "Ver los campos que te asignaron en fases y publicaciones y escribir el texto o el enlace",
    "content_management:write":
      "Programar publicaciones, editar las programadas y publicadas y pedir la aprobación de los clientes",
    "form_withdrawal:write":
      "Retirar formularios enviados a revisión o ya disponibles para los clientes",
    "leads:write":
      "Cambiar su estado, añadir notas, marcarlos como leídos y convertirlos en clientes",
    "files:read": "Nombres y detalles de archivos y carpetas, nunca su contenido",
    "files:write":
      "Crear y renombrar carpetas, renombrar y mover archivos, y compartirlos o dejar de compartirlos",
    "contracts:read": "Contratos con tus clientes, con su texto y sus firmas",
    "contracts:write":
      "Redactar borradores de contratos, enviarlos a los clientes y retirarlos, pero nunca firmarlos",
    "availability:write": "Cambiar los días y las horas en que pueden reservar contigo",
    "chat_management:write":
      "Editar o eliminar los mensajes que enviaste, silenciar o reactivar chats y elegir si recibes correos sobre mensajes sin leer",
    "notification_settings:write": "Marcar notificaciones como no leídas y elegir cuáles recibes",
    "report_requests:write":
      "Solicitar informes, cambiar o retirar sus planes, cambiar revisores, reabrir informes y gestionar plantillas",
    "staff:read":
      "Nombres, correos, roles, departamentos, responsables y estado de las cuentas del personal",
    "company:write":
      "Cambiar los datos de la empresa, la zona horaria, el color de marca y los departamentos, y quitar logotipos",
    "help_center:read": "Preguntas y respuestas del Centro de ayuda, incluidas las ocultas",
    "help_center:write":
      "Añadir, editar, ocultar, ordenar y eliminar preguntas del Centro de ayuda",
  },
};
