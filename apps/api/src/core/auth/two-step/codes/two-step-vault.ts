import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
  randomBytes,
  randomInt,
} from "node:crypto";

const IV_BYTES = 12;
const TAG_BYTES = 16;
/** No 0, O, 1, I or L: people copy these by hand. */
const RECOVERY_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const RECOVERY_LENGTH = 10;

/** Who a stored secret belongs to, so one person's can't be read as another's. */
export interface Owner {
  agencyId: string;
  userId: string;
}

/**
 * Protects what two-step sign-in stores with the server's own key, so a copy
 * of the database alone gives nobody a working code. Authenticator secrets
 * are encrypted, because the server needs them back; codes are only hashed.
 */
export class TwoStepVault {
  private readonly encryptionKey: Buffer;
  private readonly codeKey: Buffer;

  constructor(serverSecret: string) {
    const derive = (use: string) =>
      Buffer.from(hkdfSync("sha256", serverSecret, "", `cpsdesk two-step ${use}`, 32));
    this.encryptionKey = derive("secrets");
    this.codeKey = derive("codes");
  }

  seal(secret: Buffer, owner: Owner): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv("aes-256-gcm", this.encryptionKey, iv).setAAD(bytesOf(owner));
    const sealed = Buffer.concat([cipher.update(secret), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString("base64");
  }

  open(sealed: string, owner: Owner): Buffer {
    const bytes = Buffer.from(sealed, "base64");
    const iv = bytes.subarray(0, IV_BYTES);
    const tag = bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
    const decipher = createDecipheriv("aes-256-gcm", this.encryptionKey, iv, {
      authTagLength: TAG_BYTES,
    })
      .setAAD(bytesOf(owner))
      .setAuthTag(tag);
    return Buffer.concat([decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]);
  }

  hashCode(code: string, owner: Owner): string {
    return createHmac("sha256", this.codeKey).update(bytesOf(owner)).update(code).digest("hex");
  }
}

const bytesOf = ({ agencyId, userId }: Owner) => Buffer.from(`${agencyId}:${userId}:`);

/** Six digits, for an email. */
export const newEmailCode = (): string => String(randomInt(1_000_000)).padStart(6, "0");

/** Such as "K7QMP-3XWRD". */
export function newRecoveryCode(): string {
  const letters = Array.from(
    { length: RECOVERY_LENGTH },
    () => RECOVERY_ALPHABET[randomInt(RECOVERY_ALPHABET.length)],
  ).join("");
  return `${letters.slice(0, 5)}-${letters.slice(5)}`;
}
