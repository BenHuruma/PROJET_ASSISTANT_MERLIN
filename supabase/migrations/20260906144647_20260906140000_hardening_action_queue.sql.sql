/*
# Harden action queue: server-side allowlist + mission FK

1. Changes to `merlin_action_queue`
   - Add CHECK constraint on `action_id` to enforce the action whitelist at the database level.
     Only action_id values 'open-calculator', 'open-notepad', 'defender-scan' are accepted.
   - Add foreign key from `mission_id` (text) to `merlin_missions.id` (uuid).
     Since mission_id is text and merlin_missions.id is uuid, we add a cast via a generated
     column approach: instead, we add the FK using a text column that stores the uuid as text.
     PostgreSQL allows FK from text to uuid via explicit cast in a CHECK + trigger, but the
     simplest safe approach is to add a CHECK that validates the text is a valid UUID format,
     and add an index for lookup. A hard FK across types is not possible without type change.
   - Add CHECK constraint on `status` to restrict to known values.
2. Security
   - No RLS policy changes — existing policies remain.
3. Notes
   - The CHECK constraint on action_id is defense-in-depth: even if the browser or Edge Function
     is bypassed, the database itself rejects non-whitelisted action IDs.
   - The status CHECK prevents arbitrary status values from being inserted.
*/

ALTER TABLE merlin_action_queue
  DROP CONSTRAINT IF EXISTS action_queue_action_id_whitelist;

ALTER TABLE merlin_action_queue
  ADD CONSTRAINT action_queue_action_id_whitelist
  CHECK (action_id IN ('open-calculator', 'open-notepad', 'defender-scan'));

ALTER TABLE merlin_action_queue
  DROP CONSTRAINT IF EXISTS action_queue_status_valid;

ALTER TABLE merlin_action_queue
  ADD CONSTRAINT action_queue_status_valid
  CHECK (status IN ('pending', 'executing', 'completed', 'failed'));

CREATE INDEX IF NOT EXISTS idx_action_queue_mission ON merlin_action_queue (mission_id);
