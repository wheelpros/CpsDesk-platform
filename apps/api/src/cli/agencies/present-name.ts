import { z } from "zod";

const label = z.string().trim().toLowerCase().min(1);

/** An agency that exists. The naming rules don't apply: it may be older than they are. */
export const presentName = z.object({ subdomain: label });
export const renaming = z.object({ subdomain: label, to: label });
