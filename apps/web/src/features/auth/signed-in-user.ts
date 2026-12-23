import type { CurrentUser } from "@cpsdesk/contracts";
import { createContext } from "react";

/**
 * The person RequireSignIn let in. Pages read them from here, not from the
 * session cache: the cache empties the moment a session ends, and a page can
 * draw once more before RequireSignIn takes it away.
 */
export const SignedInUserContext = createContext<CurrentUser | null>(null);
