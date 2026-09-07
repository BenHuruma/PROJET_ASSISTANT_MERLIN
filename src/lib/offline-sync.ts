import type { Message, Mission, Log, Preference, WebSearch } from "./types";

const QUEUE_KEY = "merlin_offline_queue";
const PENDING_FLAG = "merlin_has_pending_sync";

type QueuedOperation =
  | { table: "merlin_missions"; op: "upsert"; payload: Mission }
  | { table: "merlin_audit_logs"; op: "insert"; payload: { mission_id: string | null; event_type: string; message: string } }
  | { table: "merlin_messages"; op: "insert"; payload: { id: string; role: string; text: string; mission_id: string | null } }
  | { table: "merlin_preferences"; op: "insert"; payload: { id: string; preference_key: string; preference_value: string; source: string; confidence: string } }
  | { table: "merlin_preferences"; op: "delete"; payload: { id: string } }
  | { table: "merlin_web_searches"; op: "insert"; payload: { id: string; query: string; mode: string; status: string; allowed_domains: string[]; citations: Array<{ title: string; url: string }>; result_summary: string } };

function readQueue(): QueuedOperation[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedOperation[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(ops: QueuedOperation[]) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(ops));
    localStorage.setItem(PENDING_FLAG, ops.length > 0 ? "1" : "0");
  } catch {
    /* storage full or unavailable */
  }
}

export function enqueueOperation(op: QueuedOperation) {
  const queue = readQueue();
  queue.push(op);
  writeQueue(queue);
}

export function getPendingCount(): number {
  return readQueue().length;
}

export function hasPendingSync(): boolean {
  return localStorage.getItem(PENDING_FLAG) === "1";
}

export async function flushQueue(supabase: NonNullable<typeof import("./supabase").supabase>): Promise<{ synced: number; failed: number }> {
  const queue = readQueue();
  if (queue.length === 0) return { synced: 0, failed: 0 };

  let synced = 0;
  let failed = 0;
  const remaining: QueuedOperation[] = [];

  for (const op of queue) {
    try {
      if (op.op === "upsert") {
        const { error } = await supabase.from(op.table).upsert(op.payload as Record<string, unknown>);
        if (error) throw error;
      } else if (op.op === "insert") {
        const { error } = await supabase.from(op.table).insert(op.payload as Record<string, unknown>);
        if (error) throw error;
      } else if (op.op === "delete") {
        const { error } = await supabase.from(op.table).delete().eq("id", (op.payload as { id: string }).id);
        if (error) throw error;
      }
      synced += 1;
    } catch {
      failed += 1;
      remaining.push(op);
    }
  }

  writeQueue(remaining);
  return { synced, failed };
}
