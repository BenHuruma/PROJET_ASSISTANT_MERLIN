import { canTransition } from "./autonomy";
import { canUseTool, PermissionGrant } from "./security-policy";

export type MissionRuntime = {
  status: string;
  emergencyStopped: boolean;
  activeAgents: string[];
  failedAgents: string[];
};

export type ToolRequest = {
  agent: string;
  tool: string;
  grant: PermissionGrant;
  confirmed: boolean;
  now?: Date;
};

export type ToolDecision = {
  allowed: boolean;
  reason: "allowed" | "mission_not_running" | "emergency_stop" | "permission_denied";
};

export function startMission(mission: MissionRuntime): MissionRuntime {
  if (mission.emergencyStopped || !canTransition(mission.status, "running")) return mission;
  return { ...mission, status: "running" };
}

export function pauseMission(mission: MissionRuntime): MissionRuntime {
  if (!canTransition(mission.status, "paused")) return mission;
  return { ...mission, status: "paused" };
}

export function emergencyStop(mission: MissionRuntime): MissionRuntime {
  return { ...mission, status: "cancelled", emergencyStopped: true, activeAgents: [] };
}

export function recordAgentFailure(mission: MissionRuntime, agent: string): MissionRuntime {
  const activeAgents = mission.activeAgents.filter((activeAgent) => activeAgent !== agent);
  const failedAgents = mission.failedAgents.includes(agent) ? mission.failedAgents : [...mission.failedAgents, agent];
  return { ...mission, activeAgents, failedAgents };
}

export function requestTool(mission: MissionRuntime, request: ToolRequest): ToolDecision {
  if (mission.emergencyStopped) return { allowed: false, reason: "emergency_stop" };
  if (mission.status !== "running") return { allowed: false, reason: "mission_not_running" };
  if (!canUseTool(request.grant, request.agent, request.tool, request.now, request.confirmed)) {
    return { allowed: false, reason: "permission_denied" };
  }
  return { allowed: true, reason: "allowed" };
}
