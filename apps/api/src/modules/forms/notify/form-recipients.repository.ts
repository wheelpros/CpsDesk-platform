import { Inject, Injectable } from "@nestjs/common";
import { and, eq, forms, isNotNull, users, withTenant, type Db } from "@cpsdesk/db";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../core/database/database.module";

export interface FormPeople {
  title: string;
  author: UserRow | null;
  director: UserRow | null;
  clientPeople: UserRow[];
}

const canSignIn = and(eq(users.status, "active"), isNotNull(users.passwordHash));

/** Who could be told about a form. */
@Injectable()
export class FormRecipientsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async peopleOf(agencyId: string, formId: string): Promise<FormPeople | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [form] = await tx.select().from(forms).where(eq(forms.id, formId));
      if (!form) return null;
      const staff = await tx
        .select()
        .from(users)
        .where(and(eq(users.kind, "staff"), canSignIn));
      const clientPeople = await tx
        .select()
        .from(users)
        .where(and(eq(users.clientAccountId, form.clientAccountId), canSignIn));
      return {
        title: form.title,
        author: staff.find((person) => person.id === form.authorUserId) ?? null,
        director: staff.find((person) => person.role === "director") ?? null,
        clientPeople,
      };
    });
  }

  async activeStaff(agencyId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.kind, "staff"), canSignIn)),
    );
  }
}
