import { type ReactNode } from "react";
import {
  MessageSquare, Target, ScrollText, Eye, Zap, Brain, Settings as SettingsIcon,
  Code2, Globe, TrendingUp, Shield, AlertTriangle, CheckCircle2, Lock,
  CircleDot, Pause, Play, XCircle, Clock, Cpu, HardDrive, Battery,
  Wifi, WifiOff, RefreshCw, ArrowRight, X, Mic, MicOff, Volume2,
  Square, Send, Plus, Search, Trash2, Save, ChevronRight, Sparkles,
} from "lucide-react";
import type { View, MissionStatus } from "../lib/types";

export const navItems: { view: View; label: string; icon: typeof MessageSquare }[] = [
  { view: "chat", label: "Conversation", icon: MessageSquare },
  { view: "missions", label: "Missions", icon: Target },
  { view: "journal", label: "Journal", icon: ScrollText },
  { view: "observer", label: "Observateur", icon: Eye },
  { view: "actions", label: "Actions", icon: Zap },
  { view: "memory", label: "Mémoire", icon: Brain },
  { view: "developer", label: "Développeur", icon: Code2 },
  { view: "web", label: "Recherche web", icon: Globe },
  { view: "autonomy", label: "Autonomie", icon: TrendingUp },
  { view: "settings", label: "Paramètres", icon: SettingsIcon },
];

export const statusLabels: Record<MissionStatus, string> = {
  awaiting_approval: "En attente",
  running: "En cours",
  paused: "En pause",
  completed: "Terminée",
  cancelled: "Annulée",
};

export const statusConfig: Record<MissionStatus, { label: string; color: string; dot: string; icon: typeof Clock }> = {
  awaiting_approval: { label: "En attente", color: "text-amber-600 bg-amber-50 border-amber-200", dot: "bg-amber-400", icon: Clock },
  running: { label: "En cours", color: "text-emerald-600 bg-emerald-50 border-emerald-200", dot: "bg-emerald-500", icon: Play },
  paused: { label: "En pause", color: "text-slate-500 bg-slate-100 border-slate-200", dot: "bg-slate-400", icon: Pause },
  completed: { label: "Terminée", color: "text-primary-600 bg-primary-50 border-primary-200", dot: "bg-primary-500", icon: CheckCircle2 },
  cancelled: { label: "Annulée", color: "text-red-500 bg-red-50 border-red-200", dot: "bg-red-400", icon: XCircle },
};

export const viewTitles: Record<View, string> = {
  chat: "Conversation",
  missions: "Missions",
  journal: "Journal d'activité",
  observer: "Observateur système",
  actions: "Actions contrôlées",
  memory: "Mémoire locale",
  settings: "Paramètres",
  developer: "Agent développeur",
  web: "Recherche web",
  autonomy: "Autonomie adaptative",
};

export const nowLabel = (date: string) =>
  new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(date));

export function SectionLabel({ children }: { children: ReactNode }) {
  return <span className="section-label">{children}</span>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="eyebrow">{children}</span>;
}

export function ToggleSwitch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`toggle-switch ${checked ? "bg-primary-500" : "bg-slate-300"}`}
    >
      <span className={`toggle-knob ${checked ? "translate-x-6" : "translate-x-1"}`} />
    </button>
  );
}

export function StateIcon({ variant, icon: Icon }: { variant: "green" | "amber" | "blue" | "red" | "muted"; icon: typeof CheckCircle2 }) {
  const colors: Record<string, string> = {
    green: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400",
    amber: "bg-amber-100 text-amber-600 dark:bg-amber-900 dark:text-amber-400",
    blue: "bg-sky-100 text-sky-600 dark:bg-sky-900 dark:text-sky-400",
    red: "bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400",
    muted: "bg-slate-200 text-slate-400 dark:bg-slate-700 dark:text-slate-500",
  };
  return (
    <div className={`w-8 h-8 rounded-lg grid place-items-center flex-shrink-0 ${colors[variant]}`}>
      <Icon size={16} />
    </div>
  );
}

export function WarningBanner({ icon: Icon = AlertTriangle, title, message, variant = "amber" }: { icon?: typeof AlertTriangle; title: string; message: string; variant?: "amber" | "blue" | "red" }) {
  const colors: Record<string, string> = {
    amber: "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-400",
    blue: "bg-sky-50 border-sky-200 text-sky-700 dark:bg-sky-950 dark:border-sky-800 dark:text-sky-400",
    red: "bg-red-50 border-red-200 text-red-700 dark:bg-red-950 dark:border-red-800 dark:text-red-400",
  };
  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border ${colors[variant]} mb-6`}>
      <Icon size={18} className="flex-shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold text-sm">{title}</p>
        <p className="text-xs mt-1 opacity-90 leading-relaxed">{message}</p>
      </div>
    </div>
  );
}

export function Modal({ title, eyebrow, onClose, children, maxWidth = "max-w-lg" }: { title: string; eyebrow: string; onClose: () => void; children: ReactNode; maxWidth?: string }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 animate-fade-in" onClick={onClose}>
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
      <div className={`relative w-full ${maxWidth} bg-white rounded-2xl shadow-2xl border border-slate-200 animate-slide-up dark:bg-slate-800 dark:border-slate-700`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between p-6 pb-0">
          <div>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h2 className="text-xl font-bold text-slate-800 mt-1 dark:text-slate-100">{title}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors dark:hover:bg-slate-700 dark:hover:text-slate-200">
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export {
  Shield, AlertTriangle, CheckCircle2, Lock, CircleDot, Pause, Play, XCircle,
  Clock, Cpu, HardDrive, Battery, Wifi, WifiOff, RefreshCw, ArrowRight, X,
  Mic, MicOff, Volume2, Square, Send, Plus, Search, Trash2, Save, ChevronRight,
  Sparkles, MessageSquare, Target, ScrollText, Eye, Zap, Brain, SettingsIcon,
  Code2, Globe, TrendingUp,
};
