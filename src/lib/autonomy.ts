export type RiskLevel = "P1" | "P2" | "P3" | "P4";

export type RiskAssessment = {
  level: RiskLevel;
  label: string;
  detail: string;
  permissions: string[];
  suggestion: string;
};

const CRITICAL_PATTERN = /supprim|effac|installer|administr|sécurité|mot de passe|system32/;
const EXTERNAL_PATTERN = /envoyer|email|message|internet|web|partager/;
const MODIFICATION_PATTERN = /créer|modif|écrire|fichier|application|ouvr/;

const DETAIL_BY_LEVEL: Record<RiskLevel, string> = {
  P1: "Information locale sans modification ni sortie externe.",
  P2: "Action réversible ou modification contrôlée nécessitant une confirmation.",
  P3: "Action externe ou partage de données nécessitant une permission temporaire.",
  P4: "Action sensible ou critique interdite par défaut et soumise à une procédure renforcée.",
};

const LABEL_BY_LEVEL: Record<RiskLevel, string> = {
  P1: "Observation",
  P2: "Action réversible",
  P3: "Action externe",
  P4: "Action critique",
};

const SUGGESTION_BY_LEVEL: Record<RiskLevel, string> = {
  P1: "Automatiser la préparation d'un compte rendu, sans action directe.",
  P2: "Créer une mission planifiée avec une étape de validation avant modification.",
  P3: "Conserver l'action en mode manuel et demander une confirmation explicite à chaque étape.",
  P4: "Conserver l'action en mode manuel et demander une confirmation explicite à chaque étape.",
};

const PERMISSIONS_BY_LEVEL: Record<RiskLevel, string[]> = {
  P1: ["Lecture du contexte de session"],
  P2: ["Lecture du contexte de session", "Outil ciblé", "Confirmation avant exécution"],
  P3: ["Lecture du contexte de session", "Service externe ciblé", "Permission temporaire", "Confirmation à chaque opération"],
  P4: ["Lecture du contexte de session", "Service externe ciblé", "Permission temporaire", "Confirmation à chaque opération"],
};

export function classifyRisk(request: string): RiskLevel {
  const normalized = request.toLowerCase();
  if (CRITICAL_PATTERN.test(normalized)) return "P4";
  if (EXTERNAL_PATTERN.test(normalized)) return "P3";
  if (MODIFICATION_PATTERN.test(normalized)) return "P2";
  return "P1";
}

export function assessRequest(request: string): RiskAssessment {
  const level = classifyRisk(request);
  return {
    level,
    label: LABEL_BY_LEVEL[level],
    detail: DETAIL_BY_LEVEL[level],
    permissions: PERMISSIONS_BY_LEVEL[level],
    suggestion: SUGGESTION_BY_LEVEL[level],
  };
}

export const MISSION_TRANSITIONS: Record<string, string[]> = {
  awaiting_approval: ["running", "cancelled"],
  running: ["paused", "completed", "cancelled"],
  paused: ["running", "cancelled"],
  completed: [],
  cancelled: [],
};

export function canTransition(from: string, to: string): boolean {
  const allowed = MISSION_TRANSITIONS[from];
  return Array.isArray(allowed) && allowed.includes(to);
}
