ALTER TABLE "inquiries" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "inquiry_questions" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "inquiry_leads" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "inquiry_lead_answers" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "inquiry_lead_notes" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- Drizzle can't say SET NULL for one column of a composite key, so these live
-- here: a lead keeps its answers when a question is removed, and stays a lead
-- when the client account made from it is deleted.
ALTER TABLE "inquiry_lead_answers" ADD CONSTRAINT "inquiry_lead_answers_question_fk" FOREIGN KEY ("agency_id", "question_id")
  REFERENCES "inquiry_questions" ("agency_id", "id") ON DELETE SET NULL ("question_id");--> statement-breakpoint
ALTER TABLE "inquiry_leads" ADD CONSTRAINT "inquiry_leads_client_fk" FOREIGN KEY ("agency_id", "client_account_id")
  REFERENCES "client_accounts" ("agency_id", "id") ON DELETE SET NULL ("client_account_id");--> statement-breakpoint

-- When a staff account is deleted its inquiries go to the Director, so new
-- leads still reach someone.
CREATE FUNCTION inquiries_hand_over() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  director uuid;
BEGIN
  SELECT id INTO director FROM users
    WHERE agency_id = OLD.agency_id AND role = 'director' AND id <> OLD.id;
  IF director IS NOT NULL THEN
    UPDATE inquiries SET owner_user_id = director
      WHERE agency_id = OLD.agency_id AND owner_user_id = OLD.id;
  END IF;
  RETURN OLD;
END
$$;--> statement-breakpoint
CREATE TRIGGER inquiries_hand_over BEFORE DELETE ON "users"
  FOR EACH ROW WHEN (OLD.kind = 'staff') EXECUTE FUNCTION inquiries_hand_over();
