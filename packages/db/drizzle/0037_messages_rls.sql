ALTER TABLE "chats" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "chat_messages" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "chat_mutes" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "message_settings" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "push_subscriptions" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- A reply keeps standing if the message it quoted goes. Drizzle can't say
-- SET NULL for one column of a composite key, so this lives here.
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_reply_fk" FOREIGN KEY ("agency_id", "reply_to_id")
  REFERENCES "chat_messages" ("agency_id", "id") ON DELETE SET NULL ("reply_to_id");
