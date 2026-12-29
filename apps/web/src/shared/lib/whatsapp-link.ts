/** Opens a chat with the number. wa.me wants it as digits only, country code first. */
export const whatsappLink = (number: string) => `https://wa.me/${number.replace(/\D/g, "")}`;
