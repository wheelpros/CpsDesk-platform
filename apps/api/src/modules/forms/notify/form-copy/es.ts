import type { FormCopy } from "./form-event";

export const es: FormCopy = {
  needs_review: {
    subject: (title) => `Formulario para revisar: ${title}`,
    body: (title) => `«${title}» espera tu revisión antes de que lo vea el cliente.`,
    open: "Revisar el formulario",
  },
  released: {
    subject: (title) => `Un formulario para ti: ${title}`,
    body: (title) => `«${title}» está listo para que lo rellenes.`,
    open: "Abrir el formulario",
  },
  changed: {
    subject: (title) => `Se ha actualizado un formulario: ${title}`,
    body: (title) =>
      `«${title}» ha cambiado. Las respuestas que habías empezado se conservan donde encajan.`,
    open: "Abrir el formulario",
  },
  approved: {
    subject: (title) => `Tu formulario se ha aprobado: ${title}`,
    body: (title) => `«${title}» se ha aprobado y enviado al cliente.`,
    open: "Abrir el formulario",
  },
  returned: {
    subject: (title) => `Tu formulario se ha devuelto: ${title}`,
    body: (title) => `«${title}» ha vuelto con una nota. Ábrelo para ver qué hay que cambiar.`,
    open: "Abrir el formulario",
  },
  answered: {
    subject: (title) => `Formulario respondido: ${title}`,
    body: (title) => `El cliente ha enviado sus respuestas a «${title}».`,
    open: "Leer las respuestas",
  },
};
