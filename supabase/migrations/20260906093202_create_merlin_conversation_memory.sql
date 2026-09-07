/*
# Persist Merlin conversation memory

1. New Tables
- `merlin_messages`: stores the local conversation so Merlin can restore the session after a reload.
- `merlin_messages.id`: unique message identifier.
- `merlin_messages.role`: either `merlin` or `user`.
- `merlin_messages.text`: rendered conversation content.
- `merlin_messages.mission_id`: optional relation to the mission created from the message.
- `merlin_messages.created_at`: message timestamp.

2. Modified Tables
- No existing tables are modified.

3. Security
- Row level security is enabled on `merlin_messages`.
- This MVP has no sign-in screen and intentionally uses a single local workspace, so anon and authenticated clients can read, insert, update and delete conversation messages.

4. Important notes
- Messages are stored separately from the audit journal so clearing conversation memory does not alter audit history.
- The mission relation is nullable because ordinary chat messages do not create missions.
- The migration is idempotent and does not remove existing data.
*/

CREATE TABLE IF NOT EXISTS public.merlin_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL CHECK (role IN ('merlin', 'user')),
  text text NOT NULL,
  mission_id uuid REFERENCES public.merlin_missions(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.merlin_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_merlin_messages" ON public.merlin_messages;
CREATE POLICY "anon_read_merlin_messages" ON public.merlin_messages FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_merlin_messages" ON public.merlin_messages;
CREATE POLICY "anon_insert_merlin_messages" ON public.merlin_messages FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_merlin_messages" ON public.merlin_messages;
CREATE POLICY "anon_update_merlin_messages" ON public.merlin_messages FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_merlin_messages" ON public.merlin_messages;
CREATE POLICY "anon_delete_merlin_messages" ON public.merlin_messages FOR DELETE TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS merlin_messages_created_at_idx ON public.merlin_messages(created_at ASC);
