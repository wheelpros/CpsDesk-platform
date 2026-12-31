import type { ContractCopy } from "./contract-message";

export const es: ContractCopy = {
  to_sign: {
    subject: ({ title }) => `Un contrato para firmar: ${title}`,
    body: ({ title }) =>
      `«${title}» está listo para tu firma. Léelo y después fírmalo o pide cambios.`,
    open: "Leer y firmar",
  },
  signed: {
    subject: ({ title }) => `Contrato firmado: ${title}`,
    body: ({ title, by }) => `${by} ha firmado «${title}». Falta la firma de la otra parte.`,
    open: "Abrir el contrato",
  },
  complete: {
    subject: ({ title }) => `Firmado por ambas partes: ${title}`,
    body: ({ title }) =>
      `«${title}» ya tiene las dos firmas. Puedes abrirlo y descargarlo cuando quieras.`,
    open: "Abrir el contrato",
  },
  changes_requested: {
    subject: ({ title }) => `Cambios solicitados: ${title}`,
    body: ({ title, by }) =>
      `${by} ha pedido cambios en «${title}». Ábrelo para leer lo que ha escrito.`,
    open: "Leer la petición",
  },
  ending: {
    subject: ({ title }) => `Contrato a punto de terminar: ${title}`,
    body: ({ title, day }) =>
      `«${title}» termina el ${day}. Si el trabajo continúa, puedes renovarlo desde su página.`,
    open: "Abrir el contrato",
  },
};
