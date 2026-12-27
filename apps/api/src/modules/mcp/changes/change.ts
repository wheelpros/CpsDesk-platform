import type { WebpImage } from "../../../core/storage/image/reencode-image";
import type { ImageSource } from "../../../core/storage/image/image-links";
import { NotFoundException } from "@nestjs/common";
import { changeAreas, changeInputs, type ChangeName } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { Permission } from "@cpsdesk/permissions";
import type { z } from "zod";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import type { StaffPrincipal } from "../access/principal";
import type { RecordFacts, RecordNames } from "./record-names";

export interface ChangeContext {
  agency: AgencyRow;
  actor: Actor;
  user: UserRow;
  holds: ReadonlySet<Permission>;
  key: string;
  principal: StaffPrincipal;
}
export interface ChangeEffects {
  image?: WebpImage;
  onRollback: (cleanup: () => Promise<void>) => void;
}
interface Plan {
  image?: ImageSource;
  /** Only a digest is kept. No old private content is returned to the app. */
  state: unknown;
  /** The titles of records this change points at, so the person can recognise them. */
  names?: RecordNames;
  about?: RecordFacts;
  apply: (effects: ChangeEffects) => Promise<string | undefined>;
}
export interface Change {
  name: ChangeName;
  title: string;
  immediate: boolean;
  available: (p: StaffPrincipal) => boolean;
  plan: (context: ChangeContext, input: unknown) => Promise<Plan>;
}
export function requireChange(value: unknown): asserts value {
  if (!value) throw new NotFoundException();
}
export function change<N extends ChangeName>(
  name: N,
  title: string,
  prepare: (context: ChangeContext, args: z.output<(typeof changeInputs)[N]>) => Promise<Plan>,
  allowed?: (holds: ReadonlySet<Permission>, p: StaffPrincipal) => boolean,
): Change {
  return {
    name,
    title,
    immediate:
      name === "mark_my_messages_read" ||
      name === "mark_my_notifications_read" ||
      name === "mark_chat_read" ||
      name === "mark_client_chat_read" ||
      name === "mark_notifications_read",
    available: (p) => {
      const held = p.access.get(changeAreas[name]);
      return !!held && (!allowed || allowed(held, p));
    },
    plan: (context, input) =>
      prepare(context, changeInputs[name].parse(input) as z.output<(typeof changeInputs)[N]>),
  };
}
