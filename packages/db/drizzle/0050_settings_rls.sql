ALTER TABLE "departments" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "login_slides" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
-- Still no creating, renaming the subdomain or suspending an agency from the
-- API: only the Director's settings, on the agency's own row (tenant_settings).
GRANT UPDATE (
  name, name_ar, default_locale, brand_color,
  legal_name, website_url, support_email, support_whatsapp
) ON agencies TO cps_app;
