-- The API stays unable to create, rename or suspend an agency: the Director's
-- time zone is the one thing it may change, on its own row (tenant_settings).
GRANT UPDATE (time_zone, time_zone_set_at) ON agencies TO cps_app;
