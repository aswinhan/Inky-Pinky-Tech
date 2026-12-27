import { queryOptions } from "@tanstack/react-query";

export const RoleId = {
  TenantAdmin: "TenantAdmin",
  ContentEditor: "ContentEditor",
  Viewer: "Viewer",
} as const;

export type RoleId = (typeof RoleId)[keyof typeof RoleId];

export interface BffClaim {
  type: string;
  value: string;
}

export interface SessionUser {
  isAuthenticated: boolean;
  userId?: string;
  name?: string;
  email?: string;
  tenantId?: string;
  roles: RoleId[];
}

const VALID_ROLES = new Set<string>(Object.values(RoleId));

function isBffClaim(value: unknown): value is BffClaim {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return typeof candidate.type === "string" && typeof candidate.value === "string";
}

function parseSessionClaims(raw: unknown): SessionUser {
  if (!Array.isArray(raw)) {
    return { isAuthenticated: false, roles: [] };
  }

  const claims = raw.filter(isBffClaim);
  const findFirst = (...types: string[]): string | undefined =>
    claims.find((claim) => types.includes(claim.type))?.value;

  const roles = claims
    .filter((claim) => claim.type === "role" || claim.type === "roles")
    .map((claim) => claim.value)
    .filter((value): value is RoleId => VALID_ROLES.has(value));

  return {
    isAuthenticated: true,
    userId: findFirst("sub", "nameidentifier"),
    name: findFirst("name", "preferred_username"),
    email: findFirst("email"),
    tenantId: findFirst("tenant_id"),
    roles,
  };
}

export function hasRole(user: SessionUser | undefined, role: RoleId): boolean {
  return user?.isAuthenticated === true && user.roles.includes(role);
}

export function hasAnyRole(
  user: SessionUser | undefined,
  roles: readonly RoleId[],
): boolean {
  return (
    user?.isAuthenticated === true &&
    roles.some((role) => user.roles.includes(role))
  );
}

export function isTenantAdmin(user: SessionUser | undefined): boolean {
  return hasRole(user, RoleId.TenantAdmin);
}

export function canEditContent(user: SessionUser | undefined): boolean {
  return hasAnyRole(user, [RoleId.TenantAdmin, RoleId.ContentEditor]);
}

export const ADMIN_ACCESS_ROLES: readonly RoleId[] = [
  RoleId.TenantAdmin,
  RoleId.ContentEditor,
  RoleId.Viewer,
];

export async function fetchBffSession(): Promise<SessionUser> {
  const response = await fetch("/bff/user?slide=false", {
    credentials: "same-origin",
    headers: {
      "X-CSRF": "1",
    },
  });

  if (response.status === 401 || response.status === 403) {
    return { isAuthenticated: false, roles: [] };
  }

  if (!response.ok) {
    return { isAuthenticated: false, roles: [] };
  }

  const payload: unknown = await response.json();
  return parseSessionClaims(payload);
}

export function sessionQueryOptions() {
  return queryOptions({
    queryKey: ["bff", "session"] as const,
    queryFn: fetchBffSession,
    staleTime: 60_000,
    retry: false,
  });
}

export function buildBffLoginUrl(returnUrl?: string): string {
  const target =
    returnUrl ?? `${window.location.pathname}${window.location.search}`;
  return `/bff/login?returnUrl=${encodeURIComponent(target)}`;
}
