import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const ALLOWED_ACTIONS = new Set(["open-calculator", "open-notepad", "defender-scan"]);
const ALLOWED_STATUSES = new Set(["executing", "completed", "failed"]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const url = new URL(req.url);
    const path = url.pathname.replace("/functions/v1/merlin-action-relay", "");

    // GET /pending — Windows host polls for pending actions
    if (req.method === "GET" && (path === "/pending" || path === "")) {
      const { data, error } = await supabase
        .from("merlin_action_queue")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(1);
      if (error) throw error;
      const safeActions = (data ?? []).filter((row) => ALLOWED_ACTIONS.has(row.action_id));
      return new Response(JSON.stringify({ actions: safeActions }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // PUT /result — Windows host reports execution result
    if (req.method === "PUT" && path === "/result") {
      const body = await req.json();
      const { id, status, result_detail } = body;
      if (!id || !ALLOWED_STATUSES.has(status)) {
        return new Response(JSON.stringify({ error: "invalid result" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: existing } = await supabase
        .from("merlin_action_queue")
        .select("id, action_id, status")
        .eq("id", id)
        .maybeSingle();
      if (!existing) {
        return new Response(JSON.stringify({ error: "action not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (!ALLOWED_ACTIONS.has(existing.action_id)) {
        return new Response(JSON.stringify({ error: "action not whitelisted" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { error } = await supabase
        .from("merlin_action_queue")
        .update({
          status,
          result_detail: result_detail ?? null,
          executed_at: new Date().toISOString(),
        })
        .eq("id", id);
      if (error) throw error;
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "unknown route" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
