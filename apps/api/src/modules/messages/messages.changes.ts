import { Injectable } from "@nestjs/common";
import { change, requireChange } from "../mcp/changes/change";
import { ChatsService } from "./chats/chats.service";
import { ThreadService } from "./thread/thread.service";

@Injectable()
export class MessageChanges {
  constructor(
    private readonly chats: ChatsService,
    private readonly thread: ThreadService,
  ) {}
  tools() {
    return (["staff", "client"] as const).map((kind) =>
      change(
        kind === "staff" ? "mark_chat_read" : "mark_client_chat_read",
        "Mark your " + kind + " chat read through message seq immediately.",
        async ({ agency, user, principal }, { id, seq }) => {
          const record = await this.chats.visible(
            agency.id,
            {
              kind: "staff",
              id: user.id,
              name: user.name,
              isDirector: user.role === "director" && !!principal.directorFor?.("messages:write"),
            },
            id,
          );
          requireChange(record.chat.kind === kind && seq <= record.chat.lastSeq);
          return {
            state: null,
            apply: async () => {
              await this.thread.mark(agency.id, user, id, { seq, read: true });
              return id;
            },
          };
        },
      ),
    );
  }
}
