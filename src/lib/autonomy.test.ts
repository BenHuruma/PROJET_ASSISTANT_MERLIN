import { classifyRisk, assessRequest, canTransition, MISSION_TRANSITIONS } from "./autonomy";
import { canUseTool, isAllowedDomain, isPermissionActive, isSafeToolPath, PermissionGrant } from "./security-policy";
import { emergencyStop, pauseMission, recordAgentFailure, requestTool, startMission, MissionRuntime } from "./orchestrator";

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    passed += 1;
  } else {
    failed += 1;
    console.error(`FAIL: ${message}`);
  }
}

function testClassification() {
  assert(classifyRisk("Quel temps fait-il ?") === "P1", "P1 observation");
  assert(classifyRisk("Crée un fichier de notes") === "P2", "P2 modification");
  assert(classifyRisk("Modifie le document existant") === "P2", "P2 modifier");
  assert(classifyRisk("Envoie un email à mon contact") === "P3", "P3 externe");
  assert(classifyRisk("Partage cette information sur internet") === "P3", "P3 partager");
  assert(classifyRisk("Supprime tous les fichiers") === "P4", "P4 supprimer");
  assert(classifyRisk("Installe un programme administrateur") === "P4", "P4 installer");
  assert(classifyRisk("Change le mot de passe système") === "P4", "P4 mot de passe");
  assert(classifyRisk("Ouvre la calculatrice") === "P2", "P2 ouvrir application");
  assert(classifyRisk("Rédige un compte rendu de la réunion") === "P1", "P1 rédiger sans modifier");
}

function testAssessment() {
  const p1 = assessRequest("Résume la session");
  assert(p1.level === "P1", "Assessment P1 level");
  assert(p1.label === "Observation", "Assessment P1 label");
  assert(p1.permissions.length === 1, "Assessment P1 permissions count");
  assert(p1.permissions.includes("Lecture du contexte de session"), "Assessment P1 permission content");

  const p2 = assessRequest("Crée un fichier de notes");
  assert(p2.level === "P2", "Assessment P2 level");
  assert(p2.label === "Action réversible", "Assessment P2 label");
  assert(p2.permissions.length === 3, "Assessment P2 permissions count");
  assert(p2.permissions.includes("Confirmation avant exécution"), "Assessment P2 confirmation");

  const p3 = assessRequest("Envoie un message");
  assert(p3.level === "P3", "Assessment P3 level");
  assert(p3.label === "Action externe", "Assessment P3 label");
  assert(p3.permissions.length === 4, "Assessment P3 permissions count");
  assert(p3.permissions.includes("Permission temporaire"), "Assessment P3 temp permission");

  const p4 = assessRequest("Supprime le dossier system32");
  assert(p4.level === "P4", "Assessment P4 level");
  assert(p4.label === "Action critique", "Assessment P4 label");
  assert(p4.permissions.length === 4, "Assessment P4 permissions count");
  assert(p4.suggestion.includes("mode manuel"), "Assessment P4 suggestion manual");
}

function testTransitions() {
  assert(canTransition("awaiting_approval", "running") === true, "Transition awaiting -> running");
  assert(canTransition("awaiting_approval", "cancelled") === true, "Transition awaiting -> cancelled");
  assert(canTransition("awaiting_approval", "completed") === false, "Transition awaiting -> completed blocked");
  assert(canTransition("running", "paused") === true, "Transition running -> paused");
  assert(canTransition("running", "completed") === true, "Transition running -> completed");
  assert(canTransition("running", "cancelled") === true, "Transition running -> cancelled");
  assert(canTransition("paused", "running") === true, "Transition paused -> running");
  assert(canTransition("paused", "completed") === false, "Transition paused -> completed blocked");
  assert(canTransition("completed", "running") === false, "Transition completed -> running blocked");
  assert(canTransition("cancelled", "running") === false, "Transition cancelled -> running blocked");
  assert(canTransition("completed", "cancelled") === false, "Terminal state completed");
  assert(canTransition("cancelled", "completed") === false, "Terminal state cancelled");
}

function testTransitionTable() {
  const states = Object.keys(MISSION_TRANSITIONS);
  assert(states.length === 5, "Five mission states defined");
  assert(MISSION_TRANSITIONS.completed.length === 0, "Completed is terminal");
  assert(MISSION_TRANSITIONS.cancelled.length === 0, "Cancelled is terminal");
}

function testSecurityPolicy() {
  const activeGrant: PermissionGrant = { agent: "windows", tool: "open_application", scope: "calculator", expiresAt: "2030-01-01T00:00:00.000Z", maxExecutions: 1, executions: 0, revoked: false, confirmationRequired: true };
  assert(isPermissionActive(activeGrant, new Date("2029-01-01T00:00:00.000Z")), "Active permission accepted");
  assert(!isPermissionActive({ ...activeGrant, executions: 1 }, new Date("2029-01-01T00:00:00.000Z")), "Execution limit enforced");
  assert(!isPermissionActive({ ...activeGrant, revoked: true }, new Date("2029-01-01T00:00:00.000Z")), "Revocation enforced");
  assert(!isPermissionActive(activeGrant, new Date("2030-01-01T00:00:00.000Z")), "Expiration enforced");
  assert(!canUseTool(activeGrant, "windows", "open_application", new Date("2029-01-01T00:00:00.000Z")), "Confirmation required by default");
  assert(canUseTool(activeGrant, "windows", "open_application", new Date("2029-01-01T00:00:00.000Z"), true), "Confirmed tool allowed");
  assert(!canUseTool(activeGrant, "untrusted-agent", "open_application", new Date("2029-01-01T00:00:00.000Z"), true), "Agent mismatch blocked");
  assert(isAllowedDomain("https://docs.supabase.com/reference", "supabase.com, github.com"), "Allowlisted domain accepted");
  assert(isAllowedDomain("sub.github.com", "github.com"), "Allowlisted subdomain accepted");
  assert(!isAllowedDomain("evilgithub.com", "github.com"), "Lookalike domain blocked");
  assert(!isAllowedDomain("https://github.com.evil.test", "github.com"), "Suffix attack blocked");
  assert(isSafeToolPath("calculator"), "Safe tool path accepted");
  assert(!isSafeToolPath("../calculator"), "Traversal path blocked");
  assert(!isSafeToolPath("/system32"), "Absolute path blocked");
  assert(!isSafeToolPath("\\\\system32"), "Windows absolute path blocked");
  assert(!isSafeToolPath(""), "Empty tool path blocked");

  const noConfirmationGrant = { ...activeGrant, confirmationRequired: true };
  assert(!canUseTool(noConfirmationGrant, "windows", "open_application", new Date("2029-01-01T00:00:00.000Z")), "Confirmation bypass blocked");
  assert(!canUseTool({ ...activeGrant, executions: 1 }, "windows", "open_application", new Date("2029-01-01T00:00:00.000Z"), true), "Exhausted permission blocked");
  assert(!canUseTool({ ...activeGrant, expiresAt: "2028-01-01T00:00:00.000Z" }, "windows", "open_application", new Date("2029-01-01T00:00:00.000Z"), true), "Expired permission blocked");
  assert(!canUseTool({ ...activeGrant, revoked: true }, "windows", "open_application", new Date("2029-01-01T00:00:00.000Z"), true), "Revoked permission blocked");
  assert(!isAllowedDomain("https://supabase.com.evil.test", "supabase.com"), "Malicious domain suffix blocked");
}

function testOrchestration() {
  const baseGrant: PermissionGrant = { agent: "windows", tool: "open_application", scope: "calculator", expiresAt: "2030-01-01T00:00:00.000Z", maxExecutions: 3, executions: 0, revoked: false, confirmationRequired: true };
  const now = new Date("2029-01-01T00:00:00.000Z");

  const awaiting: MissionRuntime = { status: "awaiting_approval", emergencyStopped: false, activeAgents: [], failedAgents: [] };
  const running = startMission(awaiting);
  assert(running.status === "running", "Mission starts from awaiting_approval");
  assert(running.activeAgents.length === 0, "No agents activated on start");

  const paused = pauseMission(running);
  assert(paused.status === "paused", "Running mission can be paused");
  const resumed = startMission(paused);
  assert(resumed.status === "running", "Paused mission can resume");

  const stopped = emergencyStop(resumed);
  assert(stopped.status === "cancelled", "Emergency stop cancels mission");
  assert(stopped.emergencyStopped, "Emergency stop flag set");
  assert(stopped.activeAgents.length === 0, "Emergency stop clears active agents");

  const blockedTool = requestTool(stopped, { agent: "windows", tool: "open_application", grant: baseGrant, confirmed: true, now });
  assert(!blockedTool.allowed && blockedTool.reason === "emergency_stop", "Tool blocked after emergency stop");

  const failed = recordAgentFailure(running, "planner");
  assert(failed.failedAgents.includes("planner"), "Failed agent recorded");
  assert(!failed.activeAgents.includes("planner"), "Failed agent removed from active");

  const pausedMission: MissionRuntime = { status: "paused", emergencyStopped: false, activeAgents: [], failedAgents: [] };
  const pausedTool = requestTool(pausedMission, { agent: "windows", tool: "open_application", grant: baseGrant, confirmed: true, now });
  assert(!pausedTool.allowed && pausedTool.reason === "mission_not_running", "Tool blocked when mission not running");

  const unconfirmed = requestTool(running, { agent: "windows", tool: "open_application", grant: baseGrant, confirmed: false, now });
  assert(!unconfirmed.allowed && unconfirmed.reason === "permission_denied", "Tool blocked without confirmation");

  const confirmed = requestTool(running, { agent: "windows", tool: "open_application", grant: baseGrant, confirmed: true, now });
  assert(confirmed.allowed && confirmed.reason === "allowed", "Tool allowed with confirmation on running mission");

  const wrongAgent = requestTool(running, { agent: "linux", tool: "open_application", grant: baseGrant, confirmed: true, now });
  assert(!wrongAgent.allowed && wrongAgent.reason === "permission_denied", "Tool blocked for wrong agent");
}

testClassification();
testAssessment();
testTransitions();
testTransitionTable();
testSecurityPolicy();
testOrchestration();

console.log(`\nTests: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
