/*
# Add validated preference memory

1. New Tables
- `merlin_preferences`: stores preferences explicitly saved by the user.
- `merlin_preferences.id`: unique preference identifier.
- `merlin_preferences.preference_key`: human-readable preference name.
- `merlin_preferences.preference_value`: saved value.
- `merlin_preferences.source`: origin of the preference, defaulting to explicit user validation.
- `merlin_preferences.confidence`: confidence label for the stored information.
- `merlin_preferences.created_at`: creation timestamp.
- `merlin_preferences.updated_at`: last modification timestamp.

2. Modified Tables
- No existing tables are modified.

3. Security
- Row level security is enabled on `merlin_preferences`.
- This MVP has no sign-in screen and intentionally uses a single local workspace, so anon and authenticated clients can read, insert, update and delete these preferences.

4. Important notes
- Preferences are never created automatically by the interface; the user must save them explicitly.
- The table is separate from conversation memory so a conversation can be cleared without deleting validated preferences.
- The migration is idempotent and preserves existing data.
*/

CREATE TABLE IF NOT EXISTS public.merlin_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  preference_key text NOT NULL,
  preference_value text NOT NULL,
  source text NOT NULL DEFAULT 'Validation explicite de l’utilisateur',
  confidence text NOT NULL DEFAULT 'Validée',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.merlin_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_merlin_preferences" ON public.merlin_preferences;
CREATE POLICY "anon_read_merlin_preferences" ON public.merlin_preferences FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_merlin_preferences" ON public.merlin_preferences;
CREATE POLICY "anon_insert_merlin_preferences" ON public.merlin_preferences FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_merlin_preferences" ON public.merlin_preferences;
CREATE POLICY "anon_update_merlin_preferences" ON public.merlin_preferences FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_merlin_preferences" ON public.merlin_preferences;
CREATE POLICY "anon_delete_merlin_preferences" ON public.merlin_preferences FOR DELETE TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS merlin_preferences_updated_at_idx ON public.merlin_preferences(updated_at DESC);
