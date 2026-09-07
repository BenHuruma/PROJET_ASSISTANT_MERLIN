/*
# Create Merlin web search journal

1. New Tables
- `merlin_web_searches` stores every web research request made from the optional web agent.
- `id` uniquely identifies the request.
- `query` stores the user-entered research question.
- `mode` records whether the request was disabled, local, or connected.
- `status` records the lifecycle state visible to the user.
- `allowed_domains` stores the explicit domain allowlist used for the request.
- `citations` stores validated citation metadata as JSON.
- `result_summary` stores the user-visible result summary.
- `created_at` stores when the request was journalized.
2. Security
- Row Level Security is enabled.
- This is a single-tenant app without sign-in, so anon and authenticated roles may perform CRUD on this local workspace journal.
- Four separate CRUD policies are defined; no broad FOR ALL policy is used.
3. Important notes
- The table does not grant network access or execute searches.
- External access remains disabled until the user explicitly enables connected mode.
*/

CREATE TABLE IF NOT EXISTS public.merlin_web_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query text NOT NULL,
  mode text NOT NULL DEFAULT 'disabled',
  status text NOT NULL DEFAULT 'journalized',
  allowed_domains text[] NOT NULL DEFAULT ARRAY[]::text[],
  citations jsonb NOT NULL DEFAULT '[]'::jsonb,
  result_summary text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.merlin_web_searches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_merlin_web_searches" ON public.merlin_web_searches;
CREATE POLICY "anon_select_merlin_web_searches" ON public.merlin_web_searches FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_merlin_web_searches" ON public.merlin_web_searches;
CREATE POLICY "anon_insert_merlin_web_searches" ON public.merlin_web_searches FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_merlin_web_searches" ON public.merlin_web_searches;
CREATE POLICY "anon_update_merlin_web_searches" ON public.merlin_web_searches FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_merlin_web_searches" ON public.merlin_web_searches;
CREATE POLICY "anon_delete_merlin_web_searches" ON public.merlin_web_searches FOR DELETE TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS merlin_web_searches_created_at_idx ON public.merlin_web_searches (created_at DESC);