import { randomBytes, randomInt } from "node:crypto";

const CODE_BYTES = 16;
/** No 0, 1, i, l or o, so an address can be read out. */
const ADDRESS_LETTERS = "23456789abcdefghjkmnpqrstuvwxyz";
const ADDRESS_LENGTH = 8;

/** The secret end of a visitor's link: 128 random bits, in 22 characters. */
export const newLinkCode = () => randomBytes(CODE_BYTES).toString("base64url");

/** A copy's own address, "demo-x7k2m9qa". Not a secret: it opens nothing by itself. */
export const newCopySubdomain = () =>
  `demo-${Array.from({ length: ADDRESS_LENGTH }, () => ADDRESS_LETTERS[randomInt(ADDRESS_LETTERS.length)]).join("")}`;
