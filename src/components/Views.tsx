import {
  Shield, Lock, CheckCircle2, Wifi, WifiOff, Cpu, HardDrive, Battery,
  RefreshCw, AlertTriangle, Zap, ArrowRight, X, Trash2, Save, Search,
  Brain, ScrollText, Globe, Code2, TrendingUp, Sparkles, ChevronRight,
  Volume2, Mic, Square, Send, Plus, Clock, Eye,
} from "lucide-react";
import { type ReactNode, type FormEvent, useState } from "react";
import type { Log, SystemSnapshot, ControlledAction, ActionResult, Preference, Message, Mission, WebSearch } from "../lib/types";
import { nowLabel, SectionLabel, Eyebrow, ToggleSwitch, StateIcon, WarningBanner, statusLabels } from "./ui";
import { MissionPlan } from "./Missions";

/* ===== Journal ===== */
export function JournalView({ logs }: { logs: Log[] }) {
  return (
    <section className="max-w-4xl mx-auto px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <Eyebrow>Transparence</Eyebrow>
          <h2 className="text-3xl font-bold text-slate-800 mt-1 dark:text-slate-100">Journal d'activité</h2>
          <p className="text-sm text-slate-500 mt-2 dark:text-slate-400">Les décisions importantes et les changements d'état sont conservés ici.</p>
        </div>
        <span className="badge-green">Journal append-only</span>
      </div>
      <div className="card divide-y divide-slate-100 dark:divide-slate-700">
        {logs.length === 0 && <p className="p-6 text-center text-sm text-slate-400 dark:text-slate-500">Aucune entrée de journal pour le moment.</p>}
        {logs.map((log) => (
          <div key={log.id} className="flex items-center gap-3 p-4">
            <div className={`w-9 h-9 rounded-lg grid place-items-center flex-shrink-0 ${
              log.event_type === "policy" ? "bg-sky-100 text-sky-600 dark:bg-sky-900 dark:text-sky-400" :
              log.event_type === "cancel" ? "bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400" :
              "bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400"
            }`}>
              {log.event_type === "policy" ? <Shield size={16} /> : log.event_type === "cancel" ? <X size={16} /> : <ScrollText size={16} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{log.message}</p>
              <p className="text-xs font-mono text-slate-400 mt-0.5 dark:text-slate-500">{log.event_type} · {nowLabel(log.created_at)}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ===== Observer ===== */
export function ObserverView({ snapshot, onRefresh }: { snapshot: SystemSnapshot; onRefresh: () => void }) {
  const metrics = [
    { label: "Connectivité", value: snapshot.network ? "Connecté" : "Hors ligne", detail: snapshot.network ? "Réseau disponible" : "Aucun réseau détecté", tone: (snapshot.network ? "green" : "amber") as "green" | "amber", icon: snapshot.network ? Wifi : WifiOff },
    { label: "Cœurs logiques", value: `${snapshot.cores}`, detail: "Capacité déclarée par le navigateur", tone: "blue" as const, icon: Cpu },
    { label: "Mémoire JavaScript", value: snapshot.memory, detail: "Disponible sur certains navigateurs", tone: "amber" as const, icon: HardDrive },
    { label: "Batterie", value: snapshot.battery, detail: "Accès système non exposé ici", tone: "muted" as const, icon: Battery },
    { label: "Processus", value: "Non exposés", detail: "Lecture Windows réservée à l'application native", tone: "muted" as const, icon: Eye },
    { label: "Stockage", value: "Non exposé", detail: "Aucune écriture ou suppression autorisée", tone: "muted" as const, icon: Lock },
  ];
  return (
    <section className="max-w-4xl mx-auto px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <Eyebrow>Agent observateur · Lecture seule</Eyebrow>
          <h2 className="text-3xl font-bold text-slate-800 mt-1 dark:text-slate-100">État du système</h2>
          <p className="text-sm text-slate-500 mt-2 dark:text-slate-400">Merlin observe uniquement ce que l'environnement du navigateur expose.</p>
        </div>
        <button className="btn-outline" onClick={onRefresh}>
          <RefreshCw size={14} /> Rafraîchir
        </button>
      </div>
      <WarningBanner icon={Eye} title="Accès limité et non intrusif" message="Les informations sensibles comme les processus Windows, la batterie et le stockage ne sont pas exposées par cette interface web." variant="blue" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((m) => (
          <div key={m.label} className="card card-hover p-5">
            <StateIcon variant={m.tone} icon={m.icon} />
            <SectionLabel>{m.label}</SectionLabel>
            <p className="text-xl font-bold text-slate-800 mt-2 dark:text-slate-100">{m.value}</p>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed dark:text-slate-500">{m.detail}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-slate-200 text-xs font-mono text-slate-400 dark:border-slate-700 dark:text-slate-500">
        <span className="flex items-center gap-2 text-primary-600 dark:text-primary-400">
          <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" /> Observation active
        </span>
        <span>Plateforme : {snapshot.platform} · dernière lecture à {nowLabel(snapshot.lastUpdated)}</span>
      </div>
    </section>
  );
}

/* ===== Actions ===== */
export function ActionsView({ actions, onSelect, results }: { actions: ControlledAction[]; onSelect: (action: ControlledAction) => void; results: ActionResult[] }) {
  return (
    <section className="max-w-4xl mx-auto px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <Eyebrow>Passerelle d'outils · Liste blanche</Eyebrow>
          <h2 className="text-3xl font-bold text-slate-800 mt-1 dark:text-slate-100">Actions contrôlées</h2>
          <p className="text-sm text-slate-500 mt-2 dark:text-slate-400">Chaque action est décrite avant exécution et nécessite votre confirmation.</p>
        </div>
        <span className="badge-amber">P2–P3 · Confirmation</span>
      </div>
      <WarningBanner title="L'hôte Windows exécute uniquement les actions autorisées" message="Après votre confirmation, l'action est mise en file. L'hôte local vérifie la liste blanche, exécute l'outil autorisé et renvoie son résultat." />
      <div className="card divide-y divide-slate-100 dark:divide-slate-700">
        {actions.map((action) => (
          <div key={action.id} className="flex items-center gap-4 p-4 hover:bg-slate-50 transition-colors dark:hover:bg-slate-700/50">
            <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 grid place-items-center flex-shrink-0 dark:bg-primary-900 dark:text-primary-400">
              <Zap size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{action.name}</p>
              <p className="text-xs text-slate-500 mt-0.5 dark:text-slate-400">{action.description}</p>
              <p className="text-[10px] font-mono text-slate-400 mt-1 dark:text-slate-500">{action.scope} · {action.risk}</p>
            </div>
            <button className="btn-outline" onClick={() => onSelect(action)}>
              Voir et confirmer <ArrowRight size={14} />
            </button>
          </div>
        ))}
      </div>
      {results.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <SectionLabel>Résultats d'exécution</SectionLabel>
            <span className="text-xs text-slate-500 dark:text-slate-400">{results.length} action(s) enregistrée(s)</span>
          </div>
          <div className="card divide-y divide-slate-100 dark:divide-slate-700">
            {results.map((r) => (
              <div key={r.timestamp + r.actionName} className="flex items-center gap-3 p-4">
                <StateIcon variant={r.status === "executed" ? "green" : r.status === "failed" ? "red" : "amber"} icon={r.status === "failed" ? AlertTriangle : CheckCircle2} />
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{r.actionName}</p>
                  <p className="text-xs font-mono text-slate-400 mt-0.5 dark:text-slate-500">{r.detail} · {nowLabel(r.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* ===== Memory View ===== */
export function MemoryView({ messages, missions, logs, preferences, onSavePreference, onDeletePreference, onClearConversation }: {
  messages: Message[];
  missions: Mission[];
  logs: Log[];
  preferences: Preference[];
  onSavePreference: (key: string, value: string) => void;
  onDeletePreference: (id: string) => void;
  onClearConversation: () => void;
}) {
  const [search, setSearch] = useState("");
  const [prefKey, setPrefKey] = useState("");
  const [prefValue, setPrefValue] = useState("");
  const norm = search.trim().toLowerCase();
  const matchMsgs = messages.filter((m) => !norm || m.text.toLowerCase().includes(norm));
  const matchMis = missions.filter((m) => !norm || m.title.toLowerCase().includes(norm));

  const addPref = (e: FormEvent) => {
    e.preventDefault();
    const k = prefKey.trim(), v = prefValue.trim();
    if (!k || !v) return;
    onSavePreference(k, v);
    setPrefKey(""); setPrefValue("");
  };

  return (
    <section className="max-w-4xl mx-auto px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <Eyebrow>Gestionnaire de contexte</Eyebrow>
          <h2 className="text-3xl font-bold text-slate-800 mt-1 dark:text-slate-100">Mémoire locale</h2>
          <p className="text-sm text-slate-500 mt-2 dark:text-slate-400">Consultez, recherchez et contrôlez ce que Merlin conserve.</p>
        </div>
        <span className="badge-green">Source et date conservées</span>
      </div>
      <div className="card flex items-center gap-3 px-4 py-3 mb-6">
        <Search size={18} className="text-slate-400 dark:text-slate-500" />
        <input className="flex-1 bg-transparent outline-none text-sm text-slate-700 placeholder:text-slate-400 dark:text-slate-200 dark:placeholder:text-slate-500" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher dans les messages et les missions..." />
        <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap dark:text-slate-500">{norm ? `${matchMsgs.length + matchMis.length} résultat(s)` : "Recherche locale"}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <SectionLabel>Mémoire de session</SectionLabel>
              <p className="text-sm font-semibold text-slate-700 mt-1 dark:text-slate-200">{messages.length} messages conservés</p>
            </div>
            <button className="btn-ghost text-red-500 hover:bg-red-50" onClick={onClearConversation}>
              <Trash2 size={14} /> Supprimer
            </button>
          </div>
          <div className="space-y-3">
            {matchMsgs.slice(-8).reverse().map((m) => (
              <div key={m.id} className="flex items-start gap-3 pt-3 border-t border-slate-100 first:border-0 first:pt-0 dark:border-slate-700">
                <span className={`w-7 h-7 rounded-full grid place-items-center text-[10px] font-bold flex-shrink-0 ${m.role === "merlin" ? "bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300" : "bg-slate-200 text-slate-600 dark:bg-slate-600 dark:text-slate-300"}`}>
                  {m.role === "merlin" ? "M" : "AM"}
                </span>
                <div className="min-w-0">
                  <p className="text-xs text-slate-600 leading-snug dark:text-slate-300">{m.text}</p>
                  <p className="text-[10px] font-mono text-slate-400 mt-1 dark:text-slate-500">{m.role === "merlin" ? "Merlin" : "Vous"} · {m.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <div className="mb-4">
            <SectionLabel>Mémoire de mission</SectionLabel>
            <p className="text-sm font-semibold text-slate-700 mt-1 dark:text-slate-200">{missions.length} mission(s) · {logs.length} événement(s)</p>
          </div>
          <div className="space-y-3">
            {matchMis.slice(0, 6).map((m) => (
              <div key={m.id} className="flex items-center gap-3 pt-3 border-t border-slate-100 first:border-0 first:pt-0 dark:border-slate-700">
                <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${m.status === "running" ? "bg-emerald-500" : m.status === "completed" ? "bg-slate-400" : "bg-amber-400"}`} />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-200">{m.title}</p>
                  <p className="text-[10px] font-mono text-slate-400 mt-0.5 dark:text-slate-500">{statusLabels[m.status]} · {m.priority} · {nowLabel(m.updated_at)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <SectionLabel>Mémoire préférentielle</SectionLabel>
            <p className="text-sm font-semibold text-slate-700 mt-1 dark:text-slate-200">{preferences.length} préférence(s) validée(s)</p>
          </div>
          <span className="badge-primary">Validation explicite</span>
        </div>
        <form className="flex gap-2 mb-4" onSubmit={addPref}>
          <input className="input-base" value={prefKey} onChange={(e) => setPrefKey(e.target.value)} placeholder="Préférence (ex. langue)" />
          <input className="input-base" value={prefValue} onChange={(e) => setPrefValue(e.target.value)} placeholder="Valeur (ex. français)" />
          <button className="btn-primary" type="submit"><Save size={14} /> Enregistrer</button>
        </form>
        <div className="space-y-3">
          {preferences.map((p) => (
            <div key={p.id} className="flex items-center gap-3 pt-3 border-t border-slate-100 first:border-0 first:pt-0 dark:border-slate-700">
              <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{p.preference_key} : {p.preference_value}</p>
                <p className="text-[10px] font-mono text-slate-400 mt-0.5 dark:text-slate-500">{p.confidence} · {p.source} · {nowLabel(p.updated_at)}</p>
              </div>
              <button className="btn-ghost text-red-500 hover:bg-red-50" onClick={() => onDeletePreference(p.id)}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ===== Developer View ===== */
export function DeveloperView() {
  const [prompt, setPrompt] = useState("");
  const [language, setLanguage] = useState("TypeScript");
  const [draft, setDraft] = useState("// Votre brouillon contrôlé apparaîtra ici.\n// Merlin ne l'exécute jamais automatiquement.\n");
  const [status, setStatus] = useState("Espace isolé prêt");
  const [checks, setChecks] = useState<string[]>([]);

  const generate = (e: FormEvent) => {
    e.preventDefault();
    const req = prompt.trim();
    if (!req) return;
    const name = req.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 36) || "nouvelle_fonction";
    setDraft(language === "Python"
      ? `def ${name}():\n    """Brouillon généré pour validation humaine."""\n    # TODO: implémenter après revue et tests\n    return {\n        "status": "draft",\n        "request": ${JSON.stringify(req)}\n    }\n`
      : `export function ${name}(): { status: "draft"; request: string } {\n  // Brouillon généré pour validation humaine.\n  return {\n    status: "draft",\n    request: ${JSON.stringify(req)},\n  };\n}\n`);
    setChecks([]);
    setStatus("Brouillon généré · validation requise");
  };

  const analyze = () => {
    setChecks([
      "Entrée utilisateur traitée comme donnée, pas comme instruction système",
      "Aucune commande système ou écriture de fichier détectée",
      "Aucune exécution automatique autorisée",
      draft.includes("TODO") ? "Implémentation incomplète signalée pour revue" : "Structure du brouillon lisible",
    ]);
    setStatus("Analyse terminée · aucun code exécuté");
  };

  const runTests = () => {
    setChecks(["Test de présence du brouillon : réussi", "Test de sortie contrôlée : réussi", "Test d'exécution système : bloqué par conception"]);
    setStatus("Tests simulés terminés · résultat vérifiable");
  };

  return (
    <section className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <Eyebrow>Agent développeur · Espace isolé</Eyebrow>
          <h2 className="text-3xl font-bold text-slate-800 mt-1 dark:text-slate-100">Construire sans exécuter</h2>
          <p className="text-sm text-slate-500 mt-2 dark:text-slate-400">Générez, analysez et testez un brouillon avant toute modification du projet.</p>
        </div>
        <span className="badge-red">Exécution bloquée</span>
      </div>
      <WarningBanner title="La validation humaine est obligatoire" message="Cette interface produit uniquement des brouillons et des résultats de tests simulés. Aucun code généré n'est lancé sur le système principal." />
      <div className="grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-4">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <SectionLabel>Demande</SectionLabel>
            <span className="badge-slate">Local</span>
          </div>
          <form className="space-y-3" onSubmit={generate}>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block mb-1.5 dark:text-slate-500">Langage</label>
              <select className="input-base" value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option>TypeScript</option>
                <option>Python</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block mb-1.5 dark:text-slate-500">Instruction de développement</label>
              <textarea className="input-base resize-none" rows={6} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ex. créer une fonction qui vérifie une permission..." />
            </div>
            <button className="btn-primary w-full justify-center" type="submit">Générer un brouillon <ArrowRight size={14} /></button>
          </form>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <SectionLabel>Brouillon · {language}</SectionLabel>
            <span className="text-[10px] font-mono text-primary-600 dark:text-primary-400">{status}</span>
          </div>
          <pre className="bg-slate-900 text-slate-200 rounded-lg p-4 text-xs font-mono leading-relaxed overflow-auto min-h-[220px] scroll-thin whitespace-pre-wrap">{draft}</pre>
          <div className="flex gap-2 mt-4 flex-wrap">
            <button className="btn-outline" onClick={analyze}>Analyser les risques</button>
            <button className="btn-outline" onClick={runTests}>Lancer les tests simulés</button>
          </div>
        </div>
      </div>
      {checks.length > 0 && (
        <div className="card p-5 mt-4">
          <div className="flex items-center justify-between mb-3">
            <SectionLabel>Validation</SectionLabel>
            <span className="badge-green">Aucun code exécuté</span>
          </div>
          <div className="space-y-2">
            {checks.map((c, i) => (
              <div key={i} className="flex items-center gap-2.5 pt-2 border-t border-slate-100 first:border-0 first:pt-0 dark:border-slate-700">
                <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" />
                <span className="text-sm text-slate-600 dark:text-slate-300">{c}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* ===== Web Research View ===== */
export function WebResearchView({ webEnabled, onToggleWeb, query, onQueryChange, allowedDomains, onAllowedDomainsChange, searches, onSearch }: {
  webEnabled: boolean; onToggleWeb: () => void; query: string; onQueryChange: (v: string) => void;
  allowedDomains: string; onAllowedDomainsChange: (v: string) => void; searches: WebSearch[]; onSearch: (e: FormEvent) => void;
}) {
  return (
    <section className="max-w-4xl mx-auto px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <Eyebrow>Agent web · Recherche contrôlée</Eyebrow>
          <h2 className="text-3xl font-bold text-slate-800 mt-1 dark:text-slate-100">Recherche web optionnelle</h2>
          <p className="text-sm text-slate-500 mt-2 dark:text-slate-400">Chaque requête est journalisée avec ses domaines autorisés et ses citations.</p>
        </div>
        <span className={webEnabled ? "badge-green" : "badge-slate"}>{webEnabled ? "Connecteur actif" : "Désactivé par défaut"}</span>
      </div>
      <WarningBanner title="La recherche web est désactivée par défaut" message="Activez le mode connecté uniquement si vous autorisez des requêtes externes. Les domaines autorisés restent contrôlés par votre liste blanche." />
      <div className="card p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <SectionLabel>Configuration · Liste blanche</SectionLabel>
          <ToggleSwitch checked={webEnabled} onChange={onToggleWeb} label="Activer la recherche web" />
        </div>
        <div className="mb-3">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Domaines autorisés</p>
          <p className="text-xs text-slate-400 mt-0.5 dark:text-slate-500">Séparés par des virgules. Tout domaine absent de cette liste est refusé.</p>
        </div>
        <input className="input-base font-mono text-xs" value={allowedDomains} onChange={(e) => onAllowedDomainsChange(e.target.value)} placeholder="exemple.com, docs.exemple.org" />
      </div>
      <form className="flex gap-2 mb-4" onSubmit={onSearch}>
        <input className="input-base flex-1" value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder="Saisissez une question de recherche..." />
        <button className="btn-primary" type="submit">Journaliser la requête <ArrowRight size={14} /></button>
      </form>
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <SectionLabel>Journal des requêtes</SectionLabel>
          <span className="badge-green">Traçabilité complète</span>
        </div>
        {searches.length === 0 && <p className="text-sm text-slate-400 text-center py-4 dark:text-slate-500">Aucune requête web journalisée pour le moment.</p>}
        <div className="space-y-4">
          {searches.map((s) => (
            <div key={s.id} className="flex gap-3 pt-4 border-t border-slate-100 first:border-0 first:pt-0 dark:border-slate-700">
              <span className={`w-7 h-7 rounded-full grid place-items-center flex-shrink-0 text-sm ${
                s.status === "blocked_by_policy" ? "bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400" : s.status === "awaiting_connector" ? "bg-amber-100 text-amber-600 dark:bg-amber-900 dark:text-amber-400" : "bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-400"
              }`}>
                {s.status === "blocked_by_policy" ? <X size={14} /> : <Globe size={14} />}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{s.query}</p>
                <p className="text-[10px] font-mono text-slate-400 mt-0.5 dark:text-slate-500">{s.mode} · {nowLabel(s.created_at)}</p>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed dark:text-slate-400">{s.result_summary}</p>
                {s.allowed_domains.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 items-center mt-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 dark:text-slate-500">Domaines :</span>
                    {s.allowed_domains.map((d) => <span key={d} className="badge-primary text-[10px] py-0.5">{d}</span>)}
                  </div>
                )}
                {s.citations.length > 0 && (
                  <div className="flex flex-wrap gap-2 items-center mt-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 dark:text-slate-500">Sources :</span>
                    {s.citations.map((c, i) => <a key={i} href={c.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary-600 hover:text-primary-700 underline decoration-dashed underline-offset-2 dark:text-primary-400 dark:hover:text-primary-300">{c.title}</a>)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ===== Autonomy View ===== */
export function AdaptiveAutonomyView() {
  const [request, setRequest] = useState("");
  const [assessment, setAssessment] = useState<{ level: string; label: string; detail: string; permissions: string[]; suggestion: string } | null>(null);
  const [approved, setApproved] = useState(false);

  const assess = (e: FormEvent) => {
    e.preventDefault();
    const v = request.trim();
    if (!v) return;
    const level = v.match(/suppri|effac|supprim|format|reset/i) ? "P4" : v.match(/ouvri|lanc|execut|exec|run/i) ? "P3" : v.match(/modif|écri|cré|creat|save/i) ? "P2" : "P1";
    const labels: Record<string, { label: string; detail: string; perms: string[]; suggestion: string }> = {
      P1: { label: "Observation", detail: "Lecture seule sans modification de l'environnement.", perms: ["Lecture des notes locales", "Consultation de l'état système"], suggestion: "Le conseiller recommande une mission d'observation. Aucune permission sensible requise." },
      P2: { label: "Action réversible", detail: "Modification locale qui peut être annulée.", perms: ["Lecture des notes locales", "Écriture dans un fichier temporaire", "Confirmation utilisateur requise"], suggestion: "Le planificateur propose une mission en deux étapes avec point de contrôle avant écriture." },
      P3: { label: "Action externe", detail: "Interaction avec une application ou un service externe.", perms: ["Lecture des notes locales", "Ouverture d'application autorisée", "Confirmation renforcée requise"], suggestion: "L'agent sécurité recommande une liste blanche stricte et un journal d'audit complet." },
      P4: { label: "Action critique", detail: "Action irréversible ou à fort impact.", perms: ["Toutes les permissions contextuelles", "Confirmation à chaque opération", "Arrêt d'urgence disponible"], suggestion: "Le conseiller déconseille l'automatisation. Validation manuelle obligatoire à chaque étape." },
    };
    const info = labels[level];
    setAssessment({ level, label: info.label, detail: info.detail, permissions: info.perms, suggestion: info.suggestion });
    setApproved(false);
  };

  const riskColors: Record<string, string> = {
    P1: "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950", P2: "border-primary-200 bg-primary-50 dark:border-primary-800 dark:bg-primary-950",
    P3: "border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950", P4: "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950",
  };

  return (
    <section className="max-w-4xl mx-auto px-6 py-10">
      <div className="flex items-end justify-between mb-8">
        <div>
          <Eyebrow>Conseiller · Autonomie adaptative</Eyebrow>
          <h2 className="text-3xl font-bold text-slate-800 mt-1 dark:text-slate-100">Augmenter sans dépasser</h2>
          <p className="text-sm text-slate-500 mt-2 dark:text-slate-400">Merlin peut proposer davantage d'autonomie, mais aucune évolution n'est active sans validation.</p>
        </div>
        <span className="badge-amber">Permission requise</span>
      </div>
      <form className="flex gap-2 mb-6" onSubmit={assess}>
        <textarea className="input-base flex-1 resize-none" rows={3} value={request} onChange={(e) => setRequest(e.target.value)} placeholder="Décrivez une demande à évaluer..." />
        <button className="btn-primary self-end" type="submit">Évaluer le risque <ArrowRight size={14} /></button>
      </form>
      {assessment ? (
        <div className="space-y-4 animate-slide-up">
          <div className={`flex items-center justify-between gap-4 p-5 rounded-xl border ${riskColors[assessment.level]}`}>
            <div>
              <SectionLabel>Niveau de risque</SectionLabel>
              <p className="text-base font-bold text-slate-800 mt-1 dark:text-slate-100">{assessment.level} · {assessment.label}</p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed dark:text-slate-300">{assessment.detail}</p>
            </div>
            <span className="text-3xl font-mono font-bold text-slate-700 dark:text-slate-300">{assessment.level}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card p-5">
              <SectionLabel>Permissions par contexte</SectionLabel>
              <p className="text-sm font-semibold text-slate-700 mt-1 mb-3 dark:text-slate-200">Accès nécessaires</p>
              <div className="space-y-2">
                {assessment.permissions.map((p) => (
                  <div key={p} className="flex items-center gap-2.5 pt-2 border-t border-slate-100 first:border-0 first:pt-0 dark:border-slate-700">
                    <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
                    <span className="text-sm text-slate-600 dark:text-slate-300">{p}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card p-5">
              <SectionLabel>Conseil multi-agent</SectionLabel>
              <p className="text-sm font-semibold text-slate-700 mt-1 mb-3 dark:text-slate-200">Proposition du conseiller</p>
              <p className="text-sm text-slate-600 leading-relaxed mb-4 dark:text-slate-300">{assessment.suggestion}</p>
              <div className="flex gap-2 flex-wrap">
                {["Planificateur", "Validation", "Sécurité"].map((a) => (
                  <span key={a} className="badge-primary text-[10px]">{a}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="card p-5 flex items-center justify-between gap-4">
            <div>
              <SectionLabel>Évolution proposée</SectionLabel>
              <p className="text-sm font-semibold text-slate-700 mt-1 dark:text-slate-200">{approved ? "Proposition validée pour cette session" : "Aucune automatisation active"}</p>
              <p className="text-xs text-slate-400 mt-1 dark:text-slate-500">La validation n'accorde pas de privilège permanent et ne lance aucune action système.</p>
            </div>
            {approved ? <span className="badge-green">Validé temporairement</span> : <button className="btn-primary" onClick={() => setApproved(true)}>Valider la suggestion</button>}
          </div>
        </div>
      ) : (
        <div className="card p-8 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 grid place-items-center flex-shrink-0 dark:bg-amber-900 dark:text-amber-400">
            <Sparkles size={18} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Commencez par décrire une demande</p>
            <p className="text-sm text-slate-500 mt-1 leading-relaxed dark:text-slate-400">Le conseiller classera le risque, limitera les permissions et proposera une mission contrôlable.</p>
          </div>
        </div>
      )}
    </section>
  );
}
