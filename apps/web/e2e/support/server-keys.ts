import { createHash } from "node:crypto";

const sha256 = (text: string) => createHash("sha256").update(text);

/** A key two test servers share. The same in every process, and good for nothing else. */
export const serverKey = (name: string) => sha256(`e2e ${name}`).digest("base64url");

/** What the server that takes the key is told. */
export const serverKeyHash = (name: string) => sha256(serverKey(name)).digest("hex");
