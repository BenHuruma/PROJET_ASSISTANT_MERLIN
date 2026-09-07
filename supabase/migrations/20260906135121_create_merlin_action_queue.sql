/*
# Create action queue for native Windows host

1. New Tables
- `merlin_action_queue`
  - `id` (uuid, primary key)
  - `action_id` (text, not null) — identifies the action type (e.g. "open-calculator")
  - `action_name` (text, not null) — human-readable label
  - `mission_id` (text, nullable) — links to the mission that triggered the action
  - `status` (text, not null, default 'pending') — pending | executing | completed | failed
  - `result_detail` (text, nullable) — result message from the Windows host
  - `created_at` (timestamptz, default now())
  - `executed_at` (timestamptz, nullable)
2. Security
- Enable RLS on `merlin_action_queue`.
- Allow anon + authenticated CRUD (single-tenant, no sign-in).
3. Notes
- The web interface inserts rows with status 'pending'.
- The Windows host polls for pending rows, executes the whitelisted action,
  and updates the row with status + result_detail + executed_at.
*/

CREATE TABLE IF NOT EXISTS merlin_action_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action_id text NOT NULL,
  action_name text NOT NULL,
  mission_id text,
  status text NOT NULL DEFAULT 'pending',
  result_detail text,
  created_at timestamptz DEFAULT now(),
  executed_at timestamptz
);

ALTER TABLE merlin_action_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_action_queue" ON merlin_action_queue;
CREATE POLICY "anon_select_action_queue" ON merlin_action_queue FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_action_queue" ON merlin_action_queue;
CREATE POLICY "anon_insert_action_queue" ON merlin_action_queue FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_action_queue" ON merlin_action_queue;
CREATE POLICY "anon_update_action_queue" ON merlin_action_queue FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_action_queue" ON merlin_action_queue;
CREATE POLICY "anon_delete_action_queue" ON merlin_action_queue FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_action_queue_status ON merlin_action_queue (status);
CREATE INDEX IF NOT EXISTS idx_action_queue_created ON merlin_action_queue (created_at);
