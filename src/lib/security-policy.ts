export type PermissionGrant = {
  agent: string;
  tool: string;
  scope: string;
  expiresAt: string;
  maxExecutions: number;
  executions: number;
  revoked: boolean;
  confirmationRequired: boolean;
};

export function isPermissionActive(grant: PermissionGrant, now = new Date()): boolean {
  return !grant.revoked && grant.executions < grant.maxExecutions && new Date(grant.expiresAt).getTime() > now.getTime();
}

export function canUseTool(grant: PermissionGrant, agent: string, tool: string, now = new Date(), confirmed = false): boolean {
  return isPermissionActive(grant, now) && grant.agent === agent && grant.tool === tool && (!grant.confirmationRequired || confirmed);
}

export function isAllowedDomain(candidate: string, allowlist: string): boolean {
  const normalized = candidate.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
  const domains = allowlist.split(",").map((domain) => domain.trim().toLowerCase()).filter(Boolean);
  return domains.some((domain) => normalized === domain || normalized.endsWith(`.${domain}`));
}

export function isSafeToolPath(path: string): boolean {
  return path.length > 0 && !path.includes("..") && !path.startsWith("/") && !path.startsWith("\\");
}
