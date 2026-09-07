import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  Shield, AlertTriangle, Wifi, WifiOff, Settings as SettingsIcon,
  ArrowRight, X, Mic, MicOff, Volume2, Square, Send, Brain,
  ChevronRight, Clock, Cpu, Zap, Eye, Lock, CheckCircle2,
  Moon, Sun,
} from "lucide-react";
import { supabase } from "./lib/supabase";

import { enqueueOperation, getPendingCount, hasPendingSync, flushQueue } from "./lib/offline-sync";
import type { View, MissionStatus, Mission, Log, Message, SystemSnapshot, ControlledAction, ActionResult, Preference, WebSearch, SpeechRecognitionLike } from "./lib/types";
import type { MissionRuntime, ToolDecision } from "./lib/orchestrator";
import { requestTool, emergencyStop as orchestratorEmergencyStop } from "./lib/orchestrator";
import type { PermissionGrant } from "./lib/security-policy";
import { isPermissionActive } from "./lib/security-policy";
import { navItems, statusLabels, viewTitles, nowLabel, ToggleSwitch } from "./components/ui";
import { MissionPlan, MissionsView } from "./components/Missions";
import { JournalView, ObserverView, ActionsView, MemoryView, DeveloperView, WebResearchView, AdaptiveAutonomyView } from "./components/Views";
import { SettingsView, PermissionsModal, MemoryModal, ActionConfirmation } from "./components/Settings";

const initialMission: Mission = {
  id: "demo-mission",
  title: "Préparer une synthèse de la semaine",
  status: "awaiting_approval",
  priority: "Normale",
  risk_level: "Faible",
  plan: ["Lire les notes de session locales", "Regrouper les informations importantes", "Présenter une synthèse claire pour validation"],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const controlledActions: ControlledAction[] = [
  { id: "open-calculator", name: "Ouvrir la calculatrice", description: "Préparer l'ouverture d'une application autorisée.", risk: "P2 · Action réversible", scope: "Application autorisée", nativeOnly: true },
  { id: "open-notepad", name: "Ouvrir le bloc-notes", description: "Préparer un espace texte local sans modifier de fichier.", risk: "P2 · Action réversible", scope: "Application autorisée", nativeOnly: true },
  { id: "defender-scan", name: "Lancer une analyse Defender", description: "Demander une analyse de sécurité du système.", risk: "P3 · Confirmation renforcée", scope: "Sécurité Windows", nativeOnly: true },
];

const initialMessages: Message[] = [
  { id: "welcome-1", role: "merlin", time: "09:41", text: "Bonjour. Je suis Merlin, votre assistant personnel local. Je peux organiser une demande, proposer un plan et attendre votre validation avant toute action sensible." },
  { id: "welcome-2", role: "merlin", time: "09:41", text: "Que souhaitez-vous accomplir aujourd'hui ?" },
];

const readSystemSnapshot = (): SystemSnapshot => {
  const bp = performance as Performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } };
  const memory = bp.memory ? `${Math.round((bp.memory.usedJSHeapSize / bp.memory.jsHeapSizeLimit) * 100)}%` : "Non exposée";
  return { network: navigator.onLine, cores: navigator.hardwareConcurrency || 1, memory, battery: "Non exposée", lastUpdated: new Date().toISOString(), platform: navigator.platform || "Navigateur" };
};

function App() {
  const [view, setView] = useState<View>("chat");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [mission, setMission] = useState<Mission>(initialMission);
  const [missions, setMissions] = useState<Mission[]>([initialMission]);
  const [logs, setLogs] = useState<Log[]>([
    { id: "log-1", event_type: "session", message: "Session locale ouverte", created_at: new Date().toISOString() },
    { id: "log-2", event_type: "policy", message: "Aucune permission sensible active", created_at: new Date().toISOString() },
  ]);
  const [online, setOnline] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);
  const [showPermissions, setShowPermissions] = useState(false);
  const [showMemory, setShowMemory] = useState(false);
  const [systemSnapshot, setSystemSnapshot] = useState<SystemSnapshot>(() => readSystemSnapshot());
  const [selectedAction, setSelectedAction] = useState<ControlledAction | null>(null);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<Preference[]>([]);
  const [actionResults, setActionResults] = useState<ActionResult[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("Voix locale désactivée");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [webSearches, setWebSearches] = useState<WebSearch[]>([]);
  const [webQuery, setWebQuery] = useState("");
  const [webEnabled, setWebEnabled] = useState(false);
  const [allowedDomains, setAllowedDomains] = useState("developer.mozilla.org, supabase.com, github.com");
  const [voiceRate, setVoiceRate] = useState(0.96);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [compactMode, setCompactMode] = useState(false);
  const [confirmDestructive, setConfirmDestructive] = useState(true);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);
  const [wakeWord, setWakeWord] = useState("Merlin");
  const [darkMode, setDarkMode] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "done">("idle");
  const [activeGrants, setActiveGrants] = useState<PermissionGrant[]>([]);
  const [actionDenial, setActionDenial] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPendingSyncCount(getPendingCount());
  }, []);

  useEffect(() => {
    const refreshSystem = () => setSystemSnapshot(readSystemSnapshot());
    window.addEventListener("online", refreshSystem);
    window.addEventListener("offline", refreshSystem);
    const interval = window.setInterval(refreshSystem, 15000);
    return () => {
      window.removeEventListener("online", refreshSystem);
      window.removeEventListener("offline", refreshSystem);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [darkMode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const load = async () => {
      if (!supabase) return;
      const [{ data: missionRows }, { data: logRows }, { data: messageRows }, { data: preferenceRows }] = await Promise.all([
        supabase.from("merlin_missions").select("*").order("created_at", { ascending: false }),
        supabase.from("merlin_audit_logs").select("*").order("created_at", { ascending: false }).limit(30),
        supabase.from("merlin_messages").select("*").order("created_at", { ascending: true }).limit(100),
        supabase.from("merlin_preferences").select("*").order("updated_at", { ascending: false }),
      ]);
      const loadedMissions = (missionRows ?? []) as Mission[];
      if (loadedMissions.length) { setMissions(loadedMissions); setMission(loadedMissions[0]); }
      if (logRows?.length) setLogs(logRows as Log[]);
      if (messageRows?.length) {
        const missionById = new Map(loadedMissions.map((item) => [item.id, item]));
        setMessages(messageRows.map((item) => ({ id: item.id, role: item.role, text: item.text, time: nowLabel(item.created_at), mission: item.mission_id ? missionById.get(item.mission_id) : undefined })) as Message[]);
      }
      if (preferenceRows?.length) setPreferences(preferenceRows as Preference[]);
      const wakeEn = (preferenceRows as Preference[] ?? []).find((r) => r.preference_key === "wake_word_enabled");
      const wakeW = (preferenceRows as Preference[] ?? []).find((r) => r.preference_key === "wake_word");
      if (wakeEn) setWakeWordEnabled(wakeEn.preference_value === "true");
      if (wakeW) setWakeWord(wakeW.preference_value);
      const { data: webRows } = await supabase.from("merlin_web_searches").select("*").order("created_at", { ascending: false }).limit(30);
      if (webRows?.length) setWebSearches(webRows as WebSearch[]);
      const { data: queueRows } = await supabase.from("merlin_action_queue").select("*").order("created_at", { ascending: false }).limit(10);
      if (queueRows?.length) {
        setActionResults(queueRows.map((row) => ({ queueId: row.id, actionId: row.action_id, actionName: row.action_name, status: row.status === "completed" ? "executed" : row.status === "failed" ? "failed" : "pending", detail: row.result_detail ?? (row.status === "executing" ? "Exécution en cours sur l'hôte Windows" : "En attente de l'hôte Windows"), timestamp: row.executed_at ?? row.created_at })) as ActionResult[]);
      }
    };
    void load();
  }, []);

  // Poll action queue for status updates when actions are pending
  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;
    const hasPending = actionResults.some((r) => r.status === "pending");
    if (!hasPending) return;
    const interval = window.setInterval(async () => {
      const pendingIds = actionResults.filter((r) => r.status === "pending" && r.queueId).map((r) => r.queueId!);
      if (!pendingIds.length) return;
      const { data } = await sb.from("merlin_action_queue").select("*").in("id", pendingIds);
      if (!data) return;
      setActionResults((current) => current.map((r) => {
        const row = data.find((d) => d.id === r.queueId);
        if (!row) return r;
        if (row.status === "completed") return { ...r, status: "executed", detail: row.result_detail ?? "Exécuté avec succès", timestamp: row.executed_at ?? r.timestamp };
        if (row.status === "failed") return { ...r, status: "failed", detail: row.result_detail ?? "Échec de l'exécution", timestamp: row.executed_at ?? r.timestamp };
        if (row.status === "executing") return { ...r, detail: "Exécution en cours sur l'hôte Windows" };
        return r;
      }));
    }, 4000);
    return () => window.clearInterval(interval);
  }, [actionResults, supabase]);

  // Auto-sync when coming back online
  useEffect(() => {
    const trySync = async () => {
      if (navigator.onLine && hasPendingSync() && supabase) {
        setSyncStatus("syncing");
        const { synced, failed } = await flushQueue(supabase);
        setPendingSyncCount(getPendingCount());
        if (synced > 0 && failed === 0) setSyncStatus("done");
        else if (failed > 0) setSyncStatus("idle");
        setTimeout(() => setSyncStatus("idle"), 3000);
      }
    };
    window.addEventListener("online", trySync);
    trySync();
    return () => window.removeEventListener("online", trySync);
  }, []);

  const activeMissions = useMemo(() => missions.filter((item) => !["completed", "cancelled"].includes(item.status)).length, [missions]);

  const isOnline = online && navigator.onLine;

  const addLog = async (message: string, eventType = "mission", missionId: string | null = mission.id) => {
    const entry: Log = { id: crypto.randomUUID(), mission_id: missionId, event_type: eventType, message, created_at: new Date().toISOString() };
    setLogs((current) => [entry, ...current]);
    if (supabase) {
      const { error } = await supabase.from("merlin_audit_logs").insert({ mission_id: missionId, event_type: eventType, message });
      if (error && !navigator.onLine) enqueueOperation({ table: "merlin_audit_logs", op: "insert", payload: { mission_id: missionId, event_type: eventType, message } });
    } else if (!navigator.onLine) {
      enqueueOperation({ table: "merlin_audit_logs", op: "insert", payload: { mission_id: missionId, event_type: eventType, message } });
    }
  };

  const saveMission = async (next: Mission) => {
    setMission(next);
    setMissions((current) => [next, ...current.filter((item) => item.id !== next.id)]);
    if (supabase) {
      const { error } = await supabase.from("merlin_missions").upsert(next);
      if (error && !navigator.onLine) enqueueOperation({ table: "merlin_missions", op: "upsert", payload: next });
    } else if (!navigator.onLine) {
      enqueueOperation({ table: "merlin_missions", op: "upsert", payload: next });
    }
  };

  const persistMessage = async (message: Message) => {
    setMessages((current) => [...current, message]);
    if (!supabase) return;
    const { error } = await supabase.from("merlin_messages").insert({ id: message.id, role: message.role, text: message.text, mission_id: message.mission?.id ?? null });
    if (error) {
      if (!navigator.onLine) {
        enqueueOperation({ table: "merlin_messages", op: "insert", payload: { id: message.id, role: message.role, text: message.text, mission_id: message.mission?.id ?? null } });
        setPendingSyncCount(getPendingCount());
      } else {
        setMessageError("La mémoire de conversation n'a pas pu être mise à jour.");
      }
    }
  };

  const savePreference = async (key: string, value: string) => {
    const pref: Preference = { id: crypto.randomUUID(), preference_key: key, preference_value: value, source: "Validation explicite de l'utilisateur", confidence: "Validée", created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    setPreferences((current) => [pref, ...current]);
    if (!supabase) return;
    const { error } = await supabase.from("merlin_preferences").insert({ id: pref.id, preference_key: pref.preference_key, preference_value: pref.preference_value, source: pref.source, confidence: pref.confidence });
    if (error && !navigator.onLine) {
      enqueueOperation({ table: "merlin_preferences", op: "insert", payload: { id: pref.id, preference_key: pref.preference_key, preference_value: pref.preference_value, source: pref.source, confidence: pref.confidence } });
      setPendingSyncCount(getPendingCount());
    } else if (error) {
      setMessageError("La préférence n'a pas pu être enregistrée dans la mémoire persistante.");
    }
  };

  const deletePreference = async (id: string) => {
    setPreferences((current) => current.filter((item) => item.id !== id));
    if (!supabase) return;
    const { error } = await supabase.from("merlin_preferences").delete().eq("id", id);
    if (error && !navigator.onLine) {
      enqueueOperation({ table: "merlin_preferences", op: "delete", payload: { id } });
      setPendingSyncCount(getPendingCount());
    }
  };

  const clearConversation = async () => {
    setMessages(initialMessages);
    setMessageError(null);
    if (!supabase) return;
    const { error } = await supabase.from("merlin_messages").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) setMessageError("La conversation affichée a été effacée, mais la mémoire persistante n'a pas pu être vidée.");
  };

  const stopSpeaking = () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); setVoiceStatus(voiceEnabled ? "Voix prête" : "Voix locale désactivée"); };
  const stopListening = () => { recognitionRef.current?.abort(); recognitionRef.current = null; setIsListening(false); setVoiceStatus(voiceEnabled ? "Voix prête" : "Voix locale désactivée"); };

  const speakText = (text: string) => {
    if (!voiceEnabled || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "fr-FR"; u.rate = voiceRate; u.pitch = 1;
    u.onstart = () => setVoiceStatus("Merlin parle · cliquez pour interrompre");
    u.onend = () => setVoiceStatus("Voix prête");
    u.onerror = () => setVoiceStatus("Lecture vocale interrompue");
    window.speechSynthesis.speak(u);
  };

  const toggleListening = () => {
    if (isListening) { stopListening(); return; }
    const sw = window as typeof window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const Recognition = sw.SpeechRecognition ?? sw.webkitSpeechRecognition;
    if (!Recognition) { setVoiceStatus("Reconnaissance non disponible dans ce navigateur"); return; }
    const rec = new Recognition();
    rec.lang = "fr-FR"; rec.interimResults = true; rec.continuous = false;
    rec.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) transcript += event.results[i][0].transcript;
      setVoiceTranscript(transcript); setInput(transcript); setVoiceStatus("Transcription en cours…");
    };
    rec.onerror = () => { setIsListening(false); setVoiceStatus("Microphone indisponible ou permission refusée"); };
    rec.onend = () => { setIsListening(false); setVoiceStatus(voiceEnabled ? "Transcription prête à envoyer" : "Voix locale désactivée"); };
    recognitionRef.current = rec;
    setVoiceTranscript(""); setIsListening(true); setVoiceStatus("Écoute active · parlez maintenant");
    rec.start();
  };

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || isEmergency) return;
    stopListening();
    await persistMessage({ id: crypto.randomUUID(), role: "user", text, time: nowLabel(new Date().toISOString()) });
    setInput("");
    const newMission: Mission = { ...initialMission, id: crypto.randomUUID(), title: text, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    await saveMission(newMission);
    await addLog(`Objectif reçu : ${text}`, "intent", newMission.id);
    window.setTimeout(() => {
      void persistMessage({ id: crypto.randomUUID(), role: "merlin", time: nowLabel(new Date().toISOString()), text: "J'ai compris votre objectif. Voici une proposition de mission. Rien ne sera exécuté sans votre validation.", mission: newMission });
      speakText("J'ai compris votre objectif. Voici une proposition de mission. Rien ne sera exécuté sans votre validation.");
    }, 350);
  };

  const updateMission = async (missionId: string, status: MissionStatus, message: string) => {
    const target = missions.find((item) => item.id === missionId) ?? mission;
    const next = { ...target, status, updated_at: new Date().toISOString() };
    setMessages((current) => current.map((item) => (item.mission?.id === missionId ? { ...item, mission: next } : item)));
    await saveMission(next);
    await addLog(message, status === "cancelled" ? "cancel" : "mission", missionId);
  };

  const emergencyStop = async () => {
    stopListening(); stopSpeaking(); setIsEmergency(true);
    setActiveGrants([]);
    await updateMission(mission.id, "cancelled", "Arrêt d'urgence activé — toutes les actions en attente sont suspendues, permissions révoquées");
  };

  const buildGrant = (action: ControlledAction): PermissionGrant => {
    const now = new Date();
    const expires = new Date(now.getTime() + 5 * 60 * 1000);
    return {
      agent: "windows-host",
      tool: action.id,
      scope: action.scope,
      expiresAt: expires.toISOString(),
      maxExecutions: 1,
      executions: 0,
      revoked: false,
      confirmationRequired: true,
    };
  };

  const denialMessages: Record<ToolDecision["reason"], string> = {
    allowed: "",
    emergency_stop: "Arrêt d'urgence actif — aucune action ne peut être exécutée. Reprenez la mission avant de retenter.",
    mission_not_running: "La mission n'est pas en cours. Validez ou reprenez la mission avant de confirmer une action.",
    permission_denied: "Permission refusée par le noyau de sécurité — le grant est expiré, révoqué ou ne correspond pas à l'action demandée.",
  };

  const runWebSearch = async (event: FormEvent) => {
    event.preventDefault();
    const query = webQuery.trim();
    if (!query) return;
    const domains = allowedDomains.split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
    const search: WebSearch = {
      id: crypto.randomUUID(), query, mode: webEnabled ? "connected" : "disabled", status: webEnabled ? "awaiting_connector" : "blocked_by_policy",
      allowed_domains: domains, citations: [],
      result_summary: webEnabled ? "Requête journalisée. Aucun connecteur externe n'est actif dans cette version." : "Recherche refusée : le mode connecté est désactivé par défaut.",
      created_at: new Date().toISOString(),
    };
    setWebSearches((current) => [search, ...current]);
    setWebQuery("");
    if (supabase) {
      const { error } = await supabase.from("merlin_web_searches").insert({ id: search.id, query: search.query, mode: search.mode, status: search.status, allowed_domains: search.allowed_domains, citations: search.citations, result_summary: search.result_summary });
      if (error && !navigator.onLine) {
        enqueueOperation({ table: "merlin_web_searches", op: "insert", payload: { id: search.id, query: search.query, mode: search.mode, status: search.status, allowed_domains: search.allowed_domains, citations: search.citations, result_summary: search.result_summary } });
        setPendingSyncCount(getPendingCount());
      }
    }
  };

  const manualSync = async () => {
    if (!supabase || !navigator.onLine) return;
    setSyncStatus("syncing");
    const { synced, failed } = await flushQueue(supabase);
    setPendingSyncCount(getPendingCount());
    setSyncStatus(synced > 0 && failed === 0 ? "done" : "idle");
    setTimeout(() => setSyncStatus("idle"), 3000);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col flex-shrink-0 hidden md:flex dark:bg-slate-800 dark:border-slate-700">
        <div className="flex items-center gap-3 px-5 py-6">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white grid place-items-center font-bold text-lg shadow-sm">M</div>
          <div>
            <p className="text-sm font-bold text-slate-800 leading-none">Merlin</p>
            <p className="text-[11px] text-slate-400 mt-1">Assistant local</p>
          </div>
        </div>
        <div className="px-5 pb-3">
          <p className="text-[10px] font-mono uppercase tracking-widest text-slate-300">Espace de travail</p>
        </div>
        <nav className="flex flex-col gap-0.5 px-3 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.view}
                className={`nav-link ${view === item.view ? "nav-link-active" : ""}`}
                onClick={() => setView(item.view)}
              >
                <Icon size={17} className={view === item.view ? "text-primary-600" : "text-slate-400"} />
                <span className="flex-1">{item.label}</span>
                {item.view === "missions" && activeMissions > 0 && (
                  <span className="bg-primary-100 text-primary-700 text-[10px] font-semibold px-2 py-0.5 rounded-full">{activeMissions}</span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="px-3 pb-4 space-y-3">
          {pendingSyncCount > 0 && (
            <button
              onClick={manualSync}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium hover:bg-amber-100 transition-colors"
            >
              <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              {syncStatus === "syncing" ? "Synchronisation…" : `${pendingSyncCount} en attente · synchroniser`}
            </button>
          )}
          {syncStatus === "done" && pendingSyncCount === 0 && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 text-emerald-600 text-xs font-medium">
              <CheckCircle2 size={14} /> Synchronisé
            </div>
          )}
          <div className="flex items-center gap-2.5 px-2 py-2.5 border-t border-slate-200 dark:border-slate-700">
            <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-emerald-500" : "bg-slate-400"} ${isOnline ? "animate-pulse" : ""}`} />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold text-slate-700 leading-none dark:text-slate-200">{isOnline ? "Mode connecté" : "Mode hors ligne"}</p>
              <p className="text-[10px] text-slate-400 mt-1 leading-none dark:text-slate-500">{isOnline ? "Services externes autorisés" : "Vos données restent locales"}</p>
            </div>
            <ToggleSwitch checked={online} onChange={() => setOnline(!online)} label="Mode connecté" />
          </div>
          <button className="flex items-center gap-2.5 w-full px-2 py-2 rounded-lg hover:bg-slate-100 transition-colors text-left dark:hover:bg-slate-700">
            <span className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 grid place-items-center text-[10px] font-bold dark:bg-slate-600 dark:text-slate-300">AM</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-700 leading-none dark:text-slate-200">Alex Martin</p>
              <p className="text-[10px] text-slate-400 mt-1 leading-none dark:text-slate-500">Utilisateur principal</p>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 flex justify-around px-1 py-1.5 overflow-x-auto dark:bg-slate-800 dark:border-slate-700">
        {navItems.slice(0, 6).map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.view} className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium transition-colors ${view === item.view ? "text-primary-600 dark:text-primary-400" : "text-slate-400 dark:text-slate-500"}`} onClick={() => setView(item.view)}>
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Main */}
      <main className="flex-1 min-w-0 flex flex-col">
        <header className="h-[72px] border-b border-slate-200 px-6 lg:px-10 flex items-center justify-between bg-white/80 backdrop-blur-sm sticky top-0 z-30 dark:bg-slate-800/80 dark:border-slate-700">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-primary-500 dark:text-primary-400">Espace personnel</p>
            <h1 className="text-xl font-bold text-slate-800 mt-0.5 dark:text-slate-100">{viewTitles[view]}</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              aria-label={darkMode ? "Désactiver le mode sombre" : "Activer le mode sombre"}
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <span className="badge-green hidden sm:inline-flex">
              <Shield size={12} /> Système sécurisé
            </span>
            <button className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200" aria-label="Ouvrir les permissions" onClick={() => setShowPermissions(true)}>
              <SettingsIcon size={18} />
            </button>
            <button className="btn-danger" onClick={() => void emergencyStop()}>
              <AlertTriangle size={14} /> Arrêt d'urgence
            </button>
          </div>
        </header>

        {view === "chat" && (
          <section className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_300px] max-w-[1400px] w-full mx-auto">
            <div className="flex flex-col min-w-0 h-[calc(100vh-72px)]">
              <div className="flex items-center justify-between px-6 lg:px-10 py-4">
                <div>
                  <span className="text-xs font-semibold text-primary-600 flex items-center gap-2 dark:text-primary-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Merlin est disponible
                  </span>
                  <p className="text-xs text-slate-400 mt-1 dark:text-slate-500">Je planifie, j'explique et je demande votre accord.</p>
                </div>
                <button className="btn-ghost text-red-500" onClick={() => void clearConversation()}>Effacer</button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 lg:px-10 pb-4 scroll-thin">
                {voiceTranscript && (
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-primary-50 border border-primary-100 my-3 animate-slide-up dark:bg-primary-900/30 dark:border-primary-800">
                    <span className="w-2.5 h-2.5 rounded-full bg-primary-500 shadow-[0_0_0_4px_rgba(20,184,166,0.2)] flex-shrink-0 mt-1" />
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-widest text-primary-600 dark:text-primary-400">Transcription vocale</p>
                      <p className="text-sm text-slate-600 mt-1 dark:text-slate-300">{voiceTranscript}</p>
                    </div>
                  </div>
                )}
                {messageError && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-xs my-3 dark:bg-red-950 dark:border-red-800 dark:text-red-400">{messageError}</div>}
                {messages.map((message) => (
                  <div key={message.id} className={`flex gap-3 my-5 max-w-[760px] animate-slide-up ${message.role === "user" ? "ml-auto flex-row-reverse" : ""}`}>
                    <div className={`w-8 h-8 rounded-full grid place-items-center text-[11px] font-bold flex-shrink-0 ${message.role === "merlin" ? "bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300" : "bg-slate-200 text-slate-600 dark:bg-slate-600 dark:text-slate-300"}`}>
                      {message.role === "merlin" ? "M" : "AM"}
                    </div>
                    <div className={`min-w-0 ${message.role === "user" ? "text-right" : ""}`}>
                      <div className={`flex items-center gap-2 mb-1.5 ${message.role === "user" ? "justify-end" : ""}`}>
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{message.role === "merlin" ? "Merlin" : "Vous"}</span>
                        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">{message.time}</span>
                      </div>
                      <div className={`inline-block px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${message.role === "merlin" ? "bg-white border border-slate-200 text-slate-600 rounded-tl-sm dark:bg-slate-700 dark:border-slate-600 dark:text-slate-200" : "bg-primary-50 border border-primary-100 text-primary-800 rounded-tr-sm dark:bg-primary-900/30 dark:border-primary-800 dark:text-primary-300"}`}>
                        {message.text}
                      </div>
                      {message.mission && (
                        <MissionPlan
                          mission={message.mission}
                          onApprove={() => void updateMission(message.mission!.id, "running", "Mission validée par l'utilisateur")}
                          onPause={() => void updateMission(message.mission!.id, "paused", "Mission mise en pause par l'utilisateur")}
                          onCancel={() => void updateMission(message.mission!.id, "cancelled", "Mission annulée par l'utilisateur")}
                        />
                      )}
                    </div>
                  </div>
                ))}
                {isEmergency && (
                  <div className="my-5 p-4 rounded-xl bg-red-50 border border-red-200 max-w-[560px] mx-auto animate-slide-up dark:bg-red-950 dark:border-red-800">
                    <p className="text-sm font-bold text-red-700 dark:text-red-400">Arrêt d'urgence actif</p>
                    <p className="text-xs text-red-500 mt-1 dark:text-red-500">Les actions en attente sont suspendues. Vous pouvez reprendre depuis le panneau Missions.</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              <form className="mx-6 lg:mx-10 mb-6 card p-3 shadow-md" onSubmit={sendMessage}>
                <textarea
                  className="w-full bg-transparent outline-none resize-none text-sm text-slate-700 placeholder:text-slate-400 min-h-[36px] dark:text-slate-200 dark:placeholder:text-slate-500"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Écrivez une demande à Merlin..."
                  rows={1}
                  disabled={isEmergency}
                />
                <div className="flex items-center gap-2 py-1.5 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                  <span className={isListening ? "w-2 h-2 rounded-full bg-red-500 animate-pulse" : "w-2 h-2 rounded-full bg-slate-300"} />
                  <span>{voiceStatus}</span>
                  {isListening && <button type="button" className="ml-auto px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-600 text-[9px] font-semibold" onClick={stopListening}>Couper le micro</button>}
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                  <span className="text-[9px] font-mono text-slate-300 hidden sm:block dark:text-slate-600">Entrée pour envoyer · Maj + Entrée pour une nouvelle ligne</span>
                  <div className="flex gap-1.5 ml-auto">
                    <button type="button" className="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors dark:hover:bg-slate-700" aria-label="Activer la voix" onClick={() => { setVoiceEnabled(!voiceEnabled); if (voiceEnabled) { stopListening(); stopSpeaking(); } else setVoiceStatus("Voix prête"); }}>
                      {voiceEnabled ? <Volume2 size={16} className="text-primary-500 dark:text-primary-400" /> : <MicOff size={16} />}
                    </button>
                    <button type="button" className={`w-8 h-8 rounded-lg transition-colors ${isListening ? "bg-red-100 text-red-600 animate-pulse" : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"}`} aria-label={isListening ? "Arrêter le microphone" : "Parler à Merlin"} onClick={toggleListening}>
                      <Mic size={16} />
                    </button>
                    <button type="button" className="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors dark:hover:bg-slate-700" aria-label="Interrompre Merlin" onClick={stopSpeaking}>
                      <Square size={14} className="mx-auto" />
                    </button>
                    <button type="submit" className="w-8 h-8 rounded-lg bg-primary-600 text-white grid place-items-center hover:bg-primary-700 active:scale-90 transition-all" aria-label="Envoyer">
                      <Send size={14} />
                    </button>
                  </div>
                </div>
              </form>
            </div>
            {/* Context panel */}
            <aside className="border-l border-slate-200 bg-slate-50/50 p-6 hidden lg:block overflow-y-auto scroll-thin dark:border-slate-700 dark:bg-slate-800/50">
              <p className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-5 dark:text-slate-500">Contexte actif</p>
              <div className="border-t border-slate-200 pt-5 dark:border-slate-700">
                <p className="section-label mb-3">État du système</p>
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 grid place-items-center flex-shrink-0 dark:bg-emerald-900 dark:text-emerald-400">
                    <CheckCircle2 size={14} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Fonctionnement normal</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 dark:text-slate-500">Ressources disponibles</p>
                  </div>
                </div>
                <div className="ml-9 space-y-3">
                  <div>
                    <div className="flex justify-between text-[10px] mb-1"><span className="text-slate-500 dark:text-slate-400">Processeur</span><span className="font-mono text-slate-600 dark:text-slate-300">12%</span></div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden dark:bg-slate-700"><div className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full" style={{ width: "12%" }} /></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] mb-1"><span className="text-slate-500 dark:text-slate-400">Mémoire</span><span className="font-mono text-slate-600 dark:text-slate-300">38%</span></div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden dark:bg-slate-700"><div className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full" style={{ width: "38%" }} /></div>
                  </div>
                </div>
              </div>
              <div className="border-t border-slate-200 pt-5 mt-5 dark:border-slate-700">
                <p className="section-label mb-3">Permissions</p>
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-600 grid place-items-center flex-shrink-0 dark:bg-amber-900 dark:text-amber-400"><AlertTriangle size={14} /></div>
                  <div className="flex-1"><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Actions sensibles</p><p className="text-[10px] text-slate-400 mt-0.5 dark:text-slate-500">Aucune permission active</p></div>
                  <span className="badge-red text-[9px]">Verrouillé</span>
                </div>
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-600 grid place-items-center flex-shrink-0 dark:bg-sky-900 dark:text-sky-400"><Eye size={14} /></div>
                  <div className="flex-1"><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Lecture locale</p><p className="text-[10px] text-slate-400 mt-0.5 dark:text-slate-500">Notes et documents</p></div>
                  <span className="badge-green text-[9px]">Autorisé</span>
                </div>
                <button className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1 mt-2 dark:text-primary-400 dark:hover:text-primary-300" onClick={() => setShowPermissions(true)}>
                  Gérer les permissions <ChevronRight size={14} />
                </button>
              </div>
              <div className="border-t border-slate-200 pt-5 mt-5 dark:border-slate-700">
                <p className="section-label mb-3">Mission en cours</p>
                <div className="flex items-center gap-2.5">
                  <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${mission.status === "running" ? "bg-emerald-500" : "bg-amber-400"}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-700 truncate dark:text-slate-200">{mission.title}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 dark:text-slate-500">{statusLabels[mission.status]} · {mission.priority}</p>
                  </div>
                </div>
                <button className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1 mt-3 dark:text-primary-400 dark:hover:text-primary-300" onClick={() => setView("missions")}>
                  Voir les détails <ChevronRight size={14} />
                </button>
              </div>
              <div className="border-t border-slate-200 pt-5 mt-5 dark:border-slate-700">
                <p className="section-label mb-3">Mémoire</p>
                <p className="text-[10px] text-slate-400 leading-relaxed mb-3 dark:text-slate-500">Session et décisions de mission conservées localement.</p>
                <button className="text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1 dark:text-primary-400 dark:hover:text-primary-300" onClick={() => setShowMemory(true)}>
                  Consulter la mémoire <ChevronRight size={14} />
                </button>
              </div>
              {pendingSyncCount > 0 && (
                <div className="border-t border-slate-200 pt-5 mt-5 dark:border-slate-700">
                  <p className="section-label mb-3">Synchronisation</p>
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 dark:bg-amber-950 dark:border-amber-800">
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">{pendingSyncCount} opération(s) en attente</p>
                    <p className="text-[10px] text-amber-600 mt-1 leading-relaxed dark:text-amber-500">Vos données seront synchronisées automatiquement dès le retour du réseau.</p>
                    <button onClick={manualSync} className="mt-2 text-[10px] font-semibold text-amber-700 hover:text-amber-800 underline dark:text-amber-400 dark:hover:text-amber-300">
                      Synchroniser maintenant
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </section>
        )}

        {view === "missions" && (
          <MissionsView
            missions={missions}
            onSelect={(item) => { setMission(item); setView("chat"); }}
            onStatusChange={(item, status, message) => { setMission(item); void updateMission(item.id, status, message); }}
          />
        )}
        {view === "journal" && <JournalView logs={logs} />}
        {view === "observer" && <ObserverView snapshot={systemSnapshot} onRefresh={() => setSystemSnapshot(readSystemSnapshot())} />}
        {view === "actions" && <ActionsView actions={controlledActions} onSelect={setSelectedAction} results={actionResults} />}
        {view === "memory" && (
          <MemoryView
            messages={messages}
            missions={missions}
            logs={logs}
            preferences={preferences}
            onSavePreference={(k, v) => void savePreference(k, v)}
            onDeletePreference={(id) => void deletePreference(id)}
            onClearConversation={() => void clearConversation()}
          />
        )}
        {view === "developer" && <DeveloperView />}
        {view === "web" && <WebResearchView webEnabled={webEnabled} onToggleWeb={() => setWebEnabled(!webEnabled)} query={webQuery} onQueryChange={setWebQuery} allowedDomains={allowedDomains} onAllowedDomainsChange={setAllowedDomains} searches={webSearches} onSearch={runWebSearch} />}
        {view === "autonomy" && <AdaptiveAutonomyView />}
        {view === "settings" && (
          <SettingsView
            voiceEnabled={voiceEnabled}
            onToggleVoice={() => { const n = !voiceEnabled; setVoiceEnabled(n); if (!n) { stopListening(); stopSpeaking(); } else setVoiceStatus("Voix prête"); }}
            voiceRate={voiceRate}
            onVoiceRateChange={setVoiceRate}
            autoSpeak={autoSpeak}
            onAutoSpeakChange={setAutoSpeak}
            compactMode={compactMode}
            onCompactModeChange={setCompactMode}
            confirmDestructive={confirmDestructive}
            onConfirmDestructiveChange={setConfirmDestructive}
            wakeWordEnabled={wakeWordEnabled}
            onToggleWakeWord={() => { const n = !wakeWordEnabled; setWakeWordEnabled(n); void savePreference("wake_word_enabled", String(n)); }}
            wakeWord={wakeWord}
            onWakeWordChange={(v) => { const t = v.trim() || "Merlin"; setWakeWord(t); void savePreference("wake_word", t); }}
            online={online}
            onToggleOnline={() => setOnline(!online)}
            onClearConversation={() => void clearConversation()}
            onClearJournal={async () => { setLogs([]); if (supabase) await supabase.from("merlin_audit_logs").delete().neq("id", "00000000-0000-0000-0000-000000000000"); }}
            onClearPreferences={async () => { setPreferences([]); if (supabase) await supabase.from("merlin_preferences").delete().neq("id", "00000000-0000-0000-0000-000000000000"); }}
            preferenceCount={preferences.length}
            logCount={logs.length}
            messageCount={messages.length}
            missionCount={missions.length}
          />
        )}
        {showPermissions && <PermissionsModal online={online} onClose={() => setShowPermissions(false)} onToggleOnline={() => setOnline(!online)} />}
        {showMemory && <MemoryModal mission={mission} logs={logs} onClose={() => setShowMemory(false)} />}
        {selectedAction && (
          <ActionConfirmation
            action={selectedAction}
            denialReason={actionDenial}
            onClose={() => { setSelectedAction(null); setActionDenial(null); }}
            onConfirm={async () => {
              const grant = buildGrant(selectedAction);
              const runtime: MissionRuntime = {
                status: mission.status,
                emergencyStopped: isEmergency,
                activeAgents: isEmergency ? [] : ["windows-host"],
                failedAgents: [],
              };
              const decision = requestTool(runtime, { agent: "windows-host", tool: selectedAction.id, grant, confirmed: true });
              if (!decision.allowed) {
                const reason = denialMessages[decision.reason];
                setActionDenial(reason);
                void addLog(`Action refusée par le noyau de sécurité : ${selectedAction.name} — ${decision.reason}`, "policy", mission.id);
                return;
              }
              setActiveGrants((current) => [...current, { ...grant, executions: grant.executions + 1 }]);
              const queueRow = { action_id: selectedAction.id, action_name: selectedAction.name, mission_id: mission.id, status: "pending" };
              let queueId: string | undefined;
              if (supabase) {
                const { data, error } = await supabase.from("merlin_action_queue").insert(queueRow).select("id").maybeSingle();
                if (!error && data) queueId = data.id;
              }
              const result: ActionResult = { queueId, actionId: selectedAction.id, actionName: selectedAction.name, status: "pending", detail: "En attente de l'hôte Windows", timestamp: new Date().toISOString() };
              setActionResults((current) => [result, ...current]);
              void addLog(`Action autorisée et mise en file : ${selectedAction.name}`, "action", mission.id);
              setSelectedAction(null);
              setActionDenial(null);
              void persistMessage({ id: crypto.randomUUID(), role: "merlin", time: nowLabel(new Date().toISOString()), text: `Action mise en file : « ${selectedAction.name} ». L'hôte Windows l'exécutera dès qu'il sera actif. Vous pouvez suivre le statut dans la section Actions.` });
            }}
          />
        )}
      </main>
    </div>
  );
}

export default App;
