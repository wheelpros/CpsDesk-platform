ALTER TABLE "forms" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "form_sections" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "form_questions" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "form_responses" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "form_answers" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "form_answer_files" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "form_drafts" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- When a staff account is deleted its forms go to the Director, so none is
-- stranded and a client can still answer what they were sent.
CREATE FUNCTION forms_hand_over() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  director uuid;
BEGIN
  SELECT id INTO director FROM users
    WHERE agency_id = OLD.agency_id AND role = 'director' AND id <> OLD.id;
  IF director IS NOT NULL THEN
    UPDATE forms SET author_user_id = director
      WHERE agency_id = OLD.agency_id AND author_user_id = OLD.id;
  END IF;
  RETURN OLD;
END
$$;--> statement-breakpoint
CREATE TRIGGER forms_hand_over BEFORE DELETE ON "users"
  FOR EACH ROW WHEN (OLD.kind = 'staff') EXECUTE FUNCTION forms_hand_over();
