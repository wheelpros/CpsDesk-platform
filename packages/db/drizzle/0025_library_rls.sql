ALTER TABLE "library_folders" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "library_files" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "library_team_shares" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "library_shares" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "library_views" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

-- A deleted folder leaves its files at the top level. Drizzle can't say SET NULL
-- for one column of a composite key, so it lives here.
ALTER TABLE "library_files" ADD CONSTRAINT "library_files_folder_fk" FOREIGN KEY ("agency_id", "folder_id")
  REFERENCES "library_folders" ("agency_id", "id") ON DELETE SET NULL ("folder_id");--> statement-breakpoint

-- When a staff account is deleted its library goes to the Director, so no file
-- is stranded and what clients were given stays with them.
CREATE FUNCTION library_hand_over() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  director uuid;
BEGIN
  SELECT id INTO director FROM users
    WHERE agency_id = OLD.agency_id AND role = 'director' AND id <> OLD.id;
  IF director IS NOT NULL THEN
    UPDATE library_folders SET owner_user_id = director
      WHERE agency_id = OLD.agency_id AND owner_user_id = OLD.id;
    UPDATE library_files SET owner_user_id = director
      WHERE agency_id = OLD.agency_id AND owner_user_id = OLD.id;
  END IF;
  RETURN OLD;
END
$$;--> statement-breakpoint
CREATE TRIGGER library_hand_over BEFORE DELETE ON "users"
  FOR EACH ROW WHEN (OLD.kind = 'staff') EXECUTE FUNCTION library_hand_over();
