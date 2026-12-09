-- Audit actions read as things that happened ("meeting.cancelled"), so the
-- rows already written take the new names too. Forced RLS would hide every
-- row from the owner, so it is lifted for the update only.
ALTER TABLE "audit_events" NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
UPDATE "audit_events" SET "action" = CASE "action"
  WHEN 'meeting.direct' THEN 'meeting.scheduled'
  WHEN 'meeting.proposal' THEN 'meeting.proposed'
  WHEN 'meeting.request' THEN 'meeting.requested'
  WHEN 'meeting.booking' THEN 'meeting.booked'
  WHEN 'meeting.edit' THEN 'meeting.updated'
  WHEN 'meeting.confirm' THEN 'meeting.confirmed'
  WHEN 'meeting.decline' THEN 'meeting.declined'
  WHEN 'meeting.withdraw' THEN 'meeting.withdrawn'
  WHEN 'meeting.cancel' THEN 'meeting.cancelled'
  WHEN 'availability.save' THEN 'availability.saved'
  WHEN 'booking_request.send' THEN 'booking_request.sent'
  WHEN 'booking_request.cancel' THEN 'booking_request.cancelled'
END
WHERE "action" IN (
  'meeting.direct', 'meeting.proposal', 'meeting.request', 'meeting.booking',
  'meeting.edit', 'meeting.confirm', 'meeting.decline', 'meeting.withdraw',
  'meeting.cancel', 'availability.save', 'booking_request.send', 'booking_request.cancel'
);--> statement-breakpoint
ALTER TABLE "audit_events" FORCE ROW LEVEL SECURITY;
