-- Only the membership column may be cleared. The company and the messages remain.
ALTER TABLE "chats" ADD CONSTRAINT "chats_client_member_fk"
  FOREIGN KEY ("agency_id", "client_account_id", "client_user_id")
  REFERENCES "users" ("agency_id", "client_account_id", "id")
  ON DELETE SET NULL ("client_user_id");--> statement-breakpoint

-- A detached thread is history. It cannot be created empty or handed to another person.
CREATE FUNCTION protect_chat_member() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.kind = 'client' AND NEW.client_user_id IS NULL THEN
      RAISE EXCEPTION 'chats_member_required' USING ERRCODE = '23514';
    END IF;
  ELSIF NEW.kind IS DISTINCT FROM OLD.kind
     OR (OLD.kind = 'client' AND NEW.staff_user_id IS DISTINCT FROM OLD.staff_user_id)
     OR NEW.client_account_id IS DISTINCT FROM OLD.client_account_id
     OR (NEW.client_user_id IS DISTINCT FROM OLD.client_user_id
         AND (NEW.client_user_id IS NOT NULL OR EXISTS (
           SELECT 1 FROM users
           WHERE agency_id = OLD.agency_id AND id = OLD.client_user_id
         ))) THEN
    -- The FK can clear the member only after its referenced row has gone.
    RAISE EXCEPTION 'chats_member_required' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER chats_member_required BEFORE INSERT OR UPDATE OF
  kind, staff_user_id, client_account_id, client_user_id ON chats
  FOR EACH ROW EXECUTE FUNCTION protect_chat_member();
