import { type ReactNode } from "react";
import {
  CheckCircle2, Pause, Play, XCircle, ChevronRight, ArrowRight,
} from "lucide-react";
import type { Mission, MissionStatus } from "../lib/types";
import { statusLabels } from "./ui";

export function MissionPlan({ mission, onApprove, onPause, onCancel }: { mission: Mission; onApprove: () => void; onPause: () => void; onCancel: () => void }) {
  return (
    <div className="mt-3 rounded-xl border border-primary-200 bg-gradient-to-br from-primary-50/50 to-white p-5 shadow-sm animate-slide-up dark:border-primary-800 dark:from-primary-900/30 dark:to-slate-800">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary-500 dark:text-primary-400">Mission proposée</span>
          <h3 className="text-base font-bold text-slate-800 mt-1 dark:text-slate-100">{mission.title}</h3>
        </div>
        <span className="badge-green">Risque faible</span>
      </div>
      <div className="grid grid-cols-3 gap-4 border-y border-slate-200 my-4 py-3 dark:border-slate-700">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1 dark:text-slate-500">Priorité</p>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{mission.priority}</p>
        </div>
        <div>
          <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1 dark:text-slate-500">Agent</p>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Planificateur</p>
        </div>
        <div>
          <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-1 dark:text-slate-500">Étapes</p>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{mission.plan.length} étapes</p>
        </div>
      </div>
      <ol className="space-y-2.5">
        {mission.plan.map((step, i) => (
          <li key={i} className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300">
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 grid place-items-center flex-shrink-0 dark:bg-emerald-900 dark:text-emerald-400">
              <CheckCircle2 size={12} />
            </span>
            {step}
          </li>
        ))}
      </ol>
      <div className="flex items-center justify-between gap-3 border-t border-slate-200 mt-4 pt-4 dark:border-slate-700">
        <span className="text-xs text-slate-400 dark:text-slate-500">{statusLabels[mission.status]} · contrôle utilisateur requis</span>
        <div className="flex gap-2">
          <button className="btn-ghost text-red-500 hover:bg-red-50" onClick={onCancel}>Refuser</button>
          <button className="btn-outline" onClick={onPause}>
            {mission.status === "paused" ? <><Play size={14} /> Reprendre</> : <><Pause size={14} /> Pause</>}
          </button>
          <button className="btn-primary" onClick={onApprove}>
            {mission.status === "paused" ? "Reprendre la mission" : "Valider la mission"} <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function MissionsView({ missions, onSelect, onStatusChange }: {
  missions: Mission[];
  onSelect: (mission: Mission) => void;
  onStatusChange: (mission: Mission, status: MissionStatus, message: string) => void;
}) {
  return (
    <section className="max-w-4xl mx-auto px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <span className="eyebrow">Suivi des objectifs</span>
          <h2 className="text-3xl font-bold text-slate-800 mt-1 dark:text-slate-100">Vos missions</h2>
          <p className="text-sm text-slate-500 mt-2 dark:text-slate-400">Chaque demande reste visible, contrôlable et réversible.</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => onSelect({ ...emptyMission, id: crypto.randomUUID(), title: "Nouvelle mission", created_at: new Date().toISOString(), updated_at: new Date().toISOString() })}
        >
          + Nouvelle mission
        </button>
      </div>
      <div className="card divide-y divide-slate-100 dark:divide-slate-700">
        {missions.map((item) => (
          <div key={item.id} className="flex items-center gap-4 p-4 hover:bg-slate-50 transition-colors group dark:hover:bg-slate-700/50">
            <button className="flex items-center gap-3 flex-1 text-left" onClick={() => onSelect(item)}>
              <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${dotColor(item.status)}`} />
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.title}</p>
                <p className="text-xs text-slate-400 mt-0.5 dark:text-slate-500">
                  {statusLabels[item.status]} · {item.priority} · Risque {item.risk_level.toLowerCase()}
                </p>
              </div>
            </button>
            <div className="flex gap-1.5">
              {item.status === "running" && (
                <button className="btn-ghost" onClick={() => onStatusChange(item, "paused", "Mission mise en pause depuis la liste")}>
                  <Pause size={14} />
                </button>
              )}
              {item.status === "paused" && (
                <button className="btn-ghost" onClick={() => onStatusChange(item, "running", "Mission reprise depuis la liste")}>
                  <Play size={14} />
                </button>
              )}
              {!["completed", "cancelled"].includes(item.status) && (
                <button className="btn-ghost text-red-500 hover:bg-red-50" onClick={() => onStatusChange(item, "cancelled", "Mission annulée depuis la liste")}>
                  <XCircle size={14} />
                </button>
              )}
            </div>
            <span className="text-xs font-mono text-slate-400 hidden sm:block dark:text-slate-500">
              {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(item.updated_at))}
              <ChevronRight size={14} className="inline ml-1 text-slate-300 group-hover:text-primary-400 transition-colors dark:text-slate-600" />
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function dotColor(status: MissionStatus): string {
  const map: Record<MissionStatus, string> = {
    running: "bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]",
    paused: "bg-amber-400",
    completed: "bg-slate-400",
    cancelled: "bg-red-400",
    awaiting_approval: "bg-amber-400",
  };
  return map[status];
}

const emptyMission: Mission = {
  id: "", title: "Nouvelle mission", status: "awaiting_approval", priority: "Normale", risk_level: "Faible",
  plan: ["Analyser la demande", "Proposer un plan", "Attendre la validation"], created_at: "", updated_at: "",
};

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}
