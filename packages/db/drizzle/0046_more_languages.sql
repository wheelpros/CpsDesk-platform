ALTER TABLE "agencies" DROP CONSTRAINT "agencies_default_locale_check";--> statement-breakpoint
ALTER TABLE "sign_up_requests" DROP CONSTRAINT "sign_up_requests_locale_check";--> statement-breakpoint
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_default_locale_check" CHECK ("agencies"."default_locale" in ('en', 'ar', 'fr', 'de', 'es', 'it'));--> statement-breakpoint
ALTER TABLE "sign_up_requests" ADD CONSTRAINT "sign_up_requests_locale_check" CHECK ("sign_up_requests"."locale" in ('en', 'ar', 'fr', 'de', 'es', 'it'));