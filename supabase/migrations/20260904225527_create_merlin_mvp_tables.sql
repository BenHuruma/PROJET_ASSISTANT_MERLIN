/*
# Create Merlin MVP mission and audit tables

1. New Tables
- `merlin_missions`: stores the structured objective, status, priority, risk and plan for each local Merlin mission.
- `merlin_audit_logs`: append-only activity records for visible decisions, approvals, pauses, cancellations and emergency stops.

2. Columns
- `merlin_missions.id`: unique mission identifier.
- `merlin_missions.title`: user-facing mission objective.
- `merlin_missions.status`: current lifecycle state.
- `merlin_missions.priority`: mission priority label.
- `merlin_missions.risk_level`: evaluated risk level.
- `merlin_missions.plan`: ordered plan steps stored as JSON.
- `merlin_missions.created_at`, `updated_at`: timestamps.
- `merlin_audit_logs.id`: unique audit entry identifier.
- `merlin_audit_logs.mission_id`: optional related mission identifier.
- `merlin_audit_logs.event_type`: event category.
- `merlin_audit_logs.message`: human-readable event detail.
- `merlin_audit_logs.created_at`: event timestamp.

3. Security
- Row level security is enabled on both tables.
- This MVP has no sign-in screen and is intentionally single-tenant, so anon and authenticated clients may use the local workspace tables.
- Audit entries are append-only from the client: they can be read and inserted, but not updated or deleted.

4. Important notes
- No destructive schema changes are performed.
- JSON plan data keeps the MVP flexible while the mission lifecycle is validated in the interface.
*/

CREATE TABLE IF NOT EXISTS public.merlin_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  status text NOT NULL DEFAULT 'awaiting_approval',
  priority text NOT NULL DEFAULT 'Normale',
  risk_level text NOT NULL DEFAULT 'Faible',
  plan jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.merlin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id uuid REFERENCES public.merlin_missions(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.merlin_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merlin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_merlin_missions" ON public.merlin_missions;
CREATE POLICY "anon_read_merlin_missions" ON public.merlin_missions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_merlin_missions" ON public.merlin_missions;
CREATE POLICY "anon_insert_merlin_missions" ON public.merlin_missions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_merlin_missions" ON public.merlin_missions;
CREATE POLICY "anon_update_merlin_missions" ON public.merlin_missions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_merlin_missions" ON public.merlin_missions;
CREATE POLICY "anon_delete_merlin_missions" ON public.merlin_missions FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_read_merlin_audit_logs" ON public.merlin_audit_logs;
CREATE POLICY "anon_read_merlin_audit_logs" ON public.merlin_audit_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_merlin_audit_logs" ON public.merlin_audit_logs;
CREATE POLICY "anon_insert_merlin_audit_logs" ON public.merlin_audit_logs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_merlin_audit_logs" ON public.merlin_audit_logs;
CREATE POLICY "anon_update_merlin_audit_logs" ON public.merlin_audit_logs FOR UPDATE TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "anon_delete_merlin_audit_logs" ON public.merlin_audit_logs;
CREATE POLICY "anon_delete_merlin_audit_logs" ON public.merlin_audit_logs FOR DELETE TO anon, authenticated USING (false);

CREATE INDEX IF NOT EXISTS merlin_missions_status_idx ON public.merlin_missions(status);
CREATE INDEX IF NOT EXISTS merlin_audit_logs_created_at_idx ON public.merlin_audit_logs(created_at DESC);
