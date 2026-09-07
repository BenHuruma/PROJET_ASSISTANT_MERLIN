import { useState } from "react";
import { Volume2, Mic, Eye, Shield, Trash2, Wifi, AlertTriangle } from "lucide-react";
import { ToggleSwitch, SectionLabel, Eyebrow, Modal } from "./ui";

export function SettingsView({ voiceEnabled, onToggleVoice, voiceRate, onVoiceRateChange, autoSpeak, onAutoSpeakChange, compactMode, onCompactModeChange, confirmDestructive, onConfirmDestructiveChange, wakeWordEnabled, onToggleWakeWord, wakeWord, onWakeWordChange, online, onToggleOnline, onClearConversation, onClearJournal, onClearPreferences, preferenceCount, logCount, messageCount, missionCount }: {
  voiceEnabled: boolean; onToggleVoice: () => void; voiceRate: number; onVoiceRateChange: (r: number) => void;
  autoSpeak: boolean; onAutoSpeakChange: (v: boolean) => void;
  compactMode: boolean; onCompactModeChange: (v: boolean) => void;
  confirmDestructive: boolean; onConfirmDestructiveChange: (v: boolean) => void;
  wakeWordEnabled: boolean; onToggleWakeWord: () => void; wakeWord: string; onWakeWordChange: (v: string) => void;
  online: boolean; onToggleOnline: () => void;
  onClearConversation: () => void; onClearJournal: () => void; onClearPreferences: () => void;
  preferenceCount: number; logCount: number; messageCount: number; missionCount: number;
}) {
  const [confirmTarget, setConfirmTarget] = useState<"conversation" | "journal" | "preferences" | null>(null);
  const dataItems = [
    { label: "Messages", count: messageCount, action: "conversation" as const, button: "Effacer la conversation" },
    { label: "Entrées de journal", count: logCount, action: "journal" as const, button: "Vider le journal" },
    { label: "Préférences validées", count: preferenceCount, action: "preferences" as const, button: "Supprimer les préférences" },
  ];

  const doClear = () => {
    if (confirmTarget === "conversation") onClearConversation();
    else if (confirmTarget === "journal") onClearJournal();
    else onClearPreferences();
    setConfirmTarget(null);
  };

  return (
    <section className="max-w-4xl mx-auto px-6 py-10">
      <div className="mb-8">
        <Eyebrow>Configuration</Eyebrow>
        <h2 className="text-3xl font-bold text-slate-800 mt-1 dark:text-slate-100">Paramètres</h2>
        <p className="text-sm text-slate-500 mt-2 dark:text-slate-400">Contrôlez le comportement de Merlin, la voix et les données locales.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Volume2 size={16} className="text-primary-500 dark:text-primary-400" />
            <SectionLabel>Voix locale</SectionLabel>
          </div>
          <SettingRow title="Activer la voix" desc="Microphone et synthèse vocale natifs du navigateur">
            <ToggleSwitch checked={voiceEnabled} onChange={onToggleVoice} label="Activer la voix" />
          </SettingRow>
          <SettingRow title="Vitesse de lecture" desc="Vitesse de synthèse vocale de Merlin">
            <div className="flex items-center gap-2">
              <input type="range" min="0.5" max="1.5" step="0.05" value={voiceRate} onChange={(e) => onVoiceRateChange(parseFloat(e.target.value))} className="w-24 accent-primary-600 cursor-pointer" />
              <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap dark:text-slate-500">{voiceRate.toFixed(2)}×</span>
            </div>
          </SettingRow>
          <SettingRow title="Lecture automatique" desc="Lire les réponses de Merlin automatiquement">
            <ToggleSwitch checked={autoSpeak} onChange={() => onAutoSpeakChange(!autoSpeak)} label="Lecture automatique" />
          </SettingRow>
          <SettingRow title="Mot de réveil" desc="Activer l'écoute permanente du mot de réveil (expérimental)">
            <ToggleSwitch checked={wakeWordEnabled} onChange={onToggleWakeWord} label="Mot de réveil" />
          </SettingRow>
          <SettingRow title="Mot configuré" desc="Prononcez ce mot pour démarrer une interaction vocale">
            <div className="flex items-center gap-2">
              <input className="input-base !w-32 !py-1.5 text-sm capitalize" type="text" value={wakeWord} onChange={(e) => onWakeWordChange(e.target.value)} placeholder="Merlin" maxLength={24} />
              <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap dark:text-slate-500">{wakeWordEnabled ? "Écoute active" : "Désactivée"}</span>
            </div>
          </SettingRow>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Eye size={16} className="text-primary-500 dark:text-primary-400" />
            <SectionLabel>Affichage et ergonomie</SectionLabel>
          </div>
          <SettingRow title="Mode compact" desc="Réduire les espacements et marges">
            <ToggleSwitch checked={compactMode} onChange={() => onCompactModeChange(!compactMode)} label="Mode compact" />
          </SettingRow>
          <SettingRow title="Confirmation destructive" desc="Demander confirmation avant toute suppression">
            <ToggleSwitch checked={confirmDestructive} onChange={() => onConfirmDestructiveChange(!confirmDestructive)} label="Confirmation destructive" />
          </SettingRow>
          <SettingRow title="Mode connecté" desc="Autoriser les services externes">
            <ToggleSwitch checked={online} onChange={onToggleOnline} label="Mode connecté" />
          </SettingRow>
        </div>
      </div>
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Shield size={16} className="text-primary-500" />
          <SectionLabel>Gestion des données</SectionLabel>
          <span className="text-sm font-semibold text-slate-700 ml-auto dark:text-slate-200">{messageCount + logCount + preferenceCount + missionCount} éléments conservés</span>
        </div>
        {dataItems.map((item) => (
          <SettingRow key={item.action} title={item.label} desc={`${item.count} élément(s) conservé(s)`}>
            <button
              className="btn-ghost text-red-500 hover:bg-red-50"
              onClick={() => { if (confirmDestructive) setConfirmTarget(item.action); else if (item.action === "conversation") onClearConversation(); else if (item.action === "journal") onClearJournal(); else onClearPreferences(); }}
            >
              <Trash2 size={14} /> {item.button}
            </button>
          </SettingRow>
        ))}
      </div>
      {confirmTarget && (
        <Modal title="Supprimer définitivement ?" eyebrow="Confirmation requise" onClose={() => setConfirmTarget(null)}>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 mb-4 dark:bg-red-950 dark:border-red-800">
            <AlertTriangle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 dark:text-red-400">Cette action est irréversible. Les données sélectionnées seront supprimées de la mémoire persistante.</p>
          </div>
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setConfirmTarget(null)}>Annuler</button>
            <button className="btn-primary !bg-red-500 !border-red-500 hover:!bg-red-600 hover:!border-red-600" onClick={doClear}>
              Supprimer définitivement
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}

function SettingRow({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-t border-slate-100 first:border-0 first:pt-0 first:mt-0 mt-3 dark:border-slate-700">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</p>
        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed dark:text-slate-500">{desc}</p>
      </div>
      {children}
    </div>
  );
}

export function PermissionsModal({ online, onClose, onToggleOnline }: { online: boolean; onClose: () => void; onToggleOnline: () => void }) {
  return (
    <Modal title="Permissions" eyebrow="Gestionnaire de sécurité" onClose={onClose}>
      <p className="text-sm text-slate-500 mb-4 leading-relaxed dark:text-slate-400">Tout est interdit jusqu'à ce qu'une permission explicite l'autorise.</p>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 hover:border-primary-200 transition-colors dark:border-slate-600 dark:hover:border-primary-700">
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Lecture locale</p>
            <p className="text-xs text-slate-400 mt-0.5 dark:text-slate-500">Notes, mémoire et état du système</p>
          </div>
          <span className="badge-green">Autorisé</span>
        </div>
        <div className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 hover:border-primary-200 transition-colors dark:border-slate-600 dark:hover:border-primary-700">
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Actions sensibles</p>
            <p className="text-xs text-slate-400 mt-0.5 dark:text-slate-500">Ouverture d'application, modification de fichier</p>
          </div>
          <span className="badge-red">Verrouillé</span>
        </div>
        <div className="flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 hover:border-primary-200 transition-colors dark:border-slate-600 dark:hover:border-primary-700">
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Services connectés</p>
            <p className="text-xs text-slate-400 mt-0.5 dark:text-slate-500">Recherche externe et ressources web</p>
          </div>
          <ToggleSwitch checked={online} onChange={onToggleOnline} label="Services connectés" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-slate-200 dark:border-slate-700">
        <span className="text-xs text-slate-400 dark:text-slate-500">Chaque changement est journalisé.</span>
        <button className="btn-primary" onClick={onClose}>Fermer</button>
      </div>
    </Modal>
  );
}

export function MemoryModal({ mission, logs, onClose }: { mission: import("../lib/types").Mission; logs: import("../lib/types").Log[]; onClose: () => void }) {
  const statusLabels: Record<string, string> = { awaiting_approval: "En attente", running: "En cours", paused: "En pause", completed: "Terminée", cancelled: "Annulée" };
  return (
    <Modal title="Ce que Merlin retient" eyebrow="Mémoire locale" onClose={onClose} maxWidth="max-w-md">
      <div className="flex items-center gap-3 p-3 rounded-xl bg-primary-50 mb-4 dark:bg-primary-900/30">
        <span className="w-3 h-3 rounded-full bg-primary-500 shadow-[0_0_0_4px_rgba(20,184,166,0.2)]" />
        <div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Mémoire de mission</p>
          <p className="text-xs text-slate-400 mt-0.5 dark:text-slate-500">Objectif, plan et décisions de la mission active</p>
        </div>
      </div>
      <div className="border-t border-slate-200 pt-4 dark:border-slate-700">
        <SectionLabel>Objectif actif</SectionLabel>
        <p className="text-sm font-semibold text-slate-700 mt-1 dark:text-slate-200">{mission.title}</p>
        <p className="text-xs text-slate-400 mt-1 dark:text-slate-500">{statusLabels[mission.status]} · mis à jour à {new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(mission.updated_at))}</p>
      </div>
      <div className="border-t border-slate-200 pt-4 mt-4 dark:border-slate-700">
        <SectionLabel>Événements conservés</SectionLabel>
        <p className="text-sm font-semibold text-slate-700 mt-1 dark:text-slate-200">{logs.length} entrées de journal</p>
        <p className="text-xs text-slate-400 mt-1 dark:text-slate-500">Chaque entrée possède une date et une source de session</p>
      </div>
      <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-slate-200 dark:border-slate-700">
        <span className="text-xs text-slate-400 dark:text-slate-500">La mémoire reste sous votre contrôle.</span>
        <button className="btn-primary" onClick={onClose}>Fermer</button>
      </div>
    </Modal>
  );
}

export function ActionConfirmation({ action, denialReason, onClose, onConfirm }: { action: import("../lib/types").ControlledAction; denialReason: string | null; onClose: () => void; onConfirm: () => void }) {
  return (
    <Modal title={action.name} eyebrow="Demande de confirmation" onClose={onClose}>
      <div className="flex items-center gap-3 p-4 rounded-xl border border-primary-200 bg-primary-50 mb-4 dark:border-primary-800 dark:bg-primary-900/30">
        <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-600 grid place-items-center flex-shrink-0 dark:bg-primary-900 dark:text-primary-400">
          <Mic size={18} />
        </div>
        <div>
          <p className="text-sm font-semibold text-primary-800 dark:text-primary-300">{action.description}</p>
          <p className="text-xs text-slate-500 mt-0.5 dark:text-slate-400">{action.scope}</p>
          <p className="text-[10px] font-mono text-amber-600 mt-1 dark:text-amber-400">{action.risk}</p>
        </div>
      </div>
      {denialReason && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 mb-4 dark:bg-red-950 dark:border-red-800">
          <AlertTriangle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-700 dark:text-red-400">Action refusée par le noyau de sécurité</p>
            <p className="text-xs text-red-600 mt-1 dark:text-red-500">{denialReason}</p>
          </div>
        </div>
      )}
      <div className="text-sm leading-relaxed text-slate-600 mb-4 dark:text-slate-300">
        <p className="font-semibold text-slate-700 mb-1 dark:text-slate-200">Avant de continuer</p>
        Cette action est proposée par Merlin et sera envoyée à l'hôte Windows local uniquement après votre accord explicite. Le noyau de sécurité vérifie l'état de la mission, les permissions actives et l'absence d'arrêt d'urgence avant d'autoriser la mise en file.
      </div>
      <div className="flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Refuser</button>
        <button className="btn-primary" onClick={onConfirm}>Confirmer l'intention</button>
      </div>
    </Modal>
  );
}
