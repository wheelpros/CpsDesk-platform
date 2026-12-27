import { hashToken, newToken } from "../core/auth/tokens";

/** Prints a new key for one server to call another with. Nothing is stored. */
const key = newToken();

console.log(`Keep secret, on the server that calls:
${key}

On the server that is called (its ..._KEY_HASH setting):
${hashToken(key)}`);
