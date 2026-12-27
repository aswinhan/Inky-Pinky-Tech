import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { $api } from "@/api/client";
import type { components } from "@/api/generated/v1";
import { QueryView } from "@/components/feedback/QueryView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RoleId } from "@/lib/auth";

type ApiKeySummary = components["schemas"]["ApiKeySummaryDto"];

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: RoleId;
  status: "Active" | "Invited";
  lastActive: string;
}

const INITIAL_TEAM_MEMBERS: readonly TeamMember[] = [
  {
    id: "tm-1",
    name: "Aswin Rajan",
    email: "aswin@inkypinky.tech",
    role: RoleId.TenantAdmin,
    status: "Active",
    lastActive: "2026-12-24",
  },
  {
    id: "tm-2",
    name: "Maya Lin",
    email: "maya@inkypinky.tech",
    role: RoleId.ContentEditor,
    status: "Active",
    lastActive: "2026-12-23",
  },
  {
    id: "tm-3",
    name: "Noah Patel",
    email: "noah@inkypinky.tech",
    role: RoleId.Viewer,
    status: "Invited",
    lastActive: "Pending invite",
  },
];

const PERMISSION_MATRIX: readonly {
  capability: string;
  tenantAdmin: boolean;
  contentEditor: boolean;
  viewer: boolean;
}[] = [
  {
    capability: "Read Analytics & Dashboards",
    tenantAdmin: true,
    contentEditor: true,
    viewer: true,
  },
  {
    capability: "Edit Own Drafts",
    tenantAdmin: true,
    contentEditor: true,
    viewer: false,
  },
  {
    capability: "Edit/Delete Any Post (Resource Auth)",
    tenantAdmin: true,
    contentEditor: false,
    viewer: false,
  },
  {
    capability: "Publish Posts & Manage 301 Redirects",
    tenantAdmin: true,
    contentEditor: true,
    viewer: false,
  },
  {
    capability: "Manage Team, RBAC & Scoped API Keys",
    tenantAdmin: true,
    contentEditor: false,
    viewer: false,
  },
  {
    capability: "Run SQL Backups & Inspect Audit Logs",
    tenantAdmin: true,
    contentEditor: false,
    viewer: false,
  },
];

const AVAILABLE_SCOPES = [
  "publishing:read",
  "publishing:write",
  "media:upload",
  "discovery:read",
  "analytics:read",
] as const;

function buildOneTimeKey(prefix: string): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return `ipt_${prefix}_${suffix}`;
}

function formatUtcDate(iso: string | null | undefined): string {
  if (!iso) {
    return "Never";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toISOString().slice(0, 10);
}

export interface RbacSettingsViewProps {
  readOnly?: boolean;
}

export function RbacSettingsView({ readOnly = false }: RbacSettingsViewProps) {
  const [teamMembers, setTeamMembers] =
    useState<readonly TeamMember[]>(INITIAL_TEAM_MEMBERS);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<RoleId>(RoleId.ContentEditor);

  const [createKeyOpen, setCreateKeyOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    "publishing:read",
  ]);

  const [revealedKey, setRevealedKey] = useState<{
    name: string;
    plaintext: string;
    prefix: string;
  } | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [createdKeys, setCreatedKeys] = useState<ApiKeySummary[]>([]);
  const [revokedIds, setRevokedIds] = useState<string[]>([]);

  const apiKeysQuery = useQuery(
    $api.queryOptions("get", "/api/v1/rbac/api-keys"),
  );

  const combinedKeys: ApiKeySummary[] = [
    ...createdKeys,
    ...(apiKeysQuery.data ?? []),
  ].map((key) =>
    revokedIds.includes(key.id) ? { ...key, isRevoked: true } : key,
  );

  const handleInviteSubmit = (): void => {
    const trimmed = inviteEmail.trim();
    if (!trimmed) {
      return;
    }
    const newMember: TeamMember = {
      id: `tm-${String(Date.now())}`,
      name: trimmed.split("@")[0] ?? trimmed,
      email: trimmed,
      role: inviteRole,
      status: "Invited",
      lastActive: "Pending invite",
    };
    setTeamMembers((prev) => [newMember, ...prev]);
    setInviteEmail("");
    setInviteRole(RoleId.ContentEditor);
    setInviteOpen(false);
  };

  const toggleScope = (scope: string): void => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );
  };

  const handleCreateApiKey = (): void => {
    const trimmed = keyName.trim();
    if (!trimmed || selectedScopes.length === 0) {
      return;
    }
    const prefix = "live";
    const plaintext = buildOneTimeKey(prefix);
    const created: ApiKeySummary = {
      id: crypto.randomUUID(),
      name: trimmed,
      prefix: `ipt_${prefix}_****`,
      scopes: [...selectedScopes],
      isRevoked: false,
      lastUsedAtUtc: null,
      createdAtUtc: new Date().toISOString(),
    };
    setCreatedKeys((prev) => [created, ...prev]);
    setCreateKeyOpen(false);
    setKeyName("");
    setSelectedScopes(["publishing:read"]);
    setCopiedSecret(false);
    setRevealedKey({
      name: trimmed,
      plaintext,
      prefix: created.prefix,
    });
  };

  const handleCopyPlaintext = (): void => {
    if (!revealedKey) {
      return;
    }
    void navigator.clipboard.writeText(revealedKey.plaintext).then(() => {
      setCopiedSecret(true);
    });
  };

  const handleRevokeKey = (id: string): void => {
    setRevokedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
              RBAC, Team &amp; Scoped API Keys
            </h2>
            <Badge variant="warning">TenantAdmin Only</Badge>
          </div>
          <p className="text-sm text-text-muted">
            Enforce least-privilege access across editorial roles and manage HMAC-SHA256 hashed machine credentials.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="tonal"
            size="sm"
            disabled={readOnly}
            onClick={() => {
              setInviteOpen(true);
            }}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Invite Member
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={readOnly}
            onClick={() => {
              setCreateKeyOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create API Key
          </Button>
        </div>
      </div>

      {/* Role Permissions Matrix */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-4 w-4 text-text-muted"
              aria-hidden="true"
            />
            <CardTitle>Role Permissions Matrix</CardTitle>
          </div>
          <CardDescription>
            Server-side pre-parsing 403 RBAC policies map directly to these three OIDC roles.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead className="border-y border-border-subtle bg-surface-chrome text-xs font-bold uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-6 py-3">Capability</th>
                <th className="px-4 py-3 text-center">TenantAdmin</th>
                <th className="px-4 py-3 text-center">ContentEditor</th>
                <th className="px-4 py-3 text-center">Viewer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.capability}>
                  <td className="px-6 py-3 font-medium text-text-primary">
                    {row.capability}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={row.tenantAdmin ? "success" : "tonal"}>
                      {row.tenantAdmin ? "Allowed" : "Denied"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={row.contentEditor ? "success" : "tonal"}>
                      {row.contentEditor ? "Allowed" : "Denied"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={row.viewer ? "success" : "tonal"}>
                      {row.viewer ? "Allowed" : "Denied"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Team Members */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-text-muted" aria-hidden="true" />
            <CardTitle>Team Members</CardTitle>
          </div>
          <CardDescription>
            Invited members onboard through OIDC / Duende BFF with zero password storage inside the SPA.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <thead className="border-y border-border-subtle bg-surface-chrome text-xs font-bold uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-6 py-3">Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {teamMembers.map((member) => (
                <tr key={member.id}>
                  <td className="px-6 py-3">
                    <div className="flex flex-col">
                      <span className="font-semibold text-text-primary">
                        {member.name}
                      </span>
                      <span className="font-mono text-xs text-text-muted">
                        {member.email}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        member.role === RoleId.TenantAdmin
                          ? "warning"
                          : "tonal"
                      }
                    >
                      {member.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        member.status === "Active" ? "success" : "warning"
                      }
                    >
                      {member.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-text-muted tabular-nums">
                    {member.lastActive}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Scoped API Keys */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-text-muted" aria-hidden="true" />
            <CardTitle>Scoped API Keys</CardTitle>
          </div>
          <CardDescription>
            Stored strictly as <code className="font-mono">HMAC-SHA256</code> hashes. Plaintext keys are displayed once at creation and never recoverable.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <QueryView
            isLoading={apiKeysQuery.isLoading}
            isError={apiKeysQuery.isError}
            error={apiKeysQuery.error}
            data={combinedKeys}
            onRetry={() => {
              void apiKeysQuery.refetch();
            }}
            forbiddenTitle="TenantAdmin access required"
            forbiddenDescription="Only TenantAdmin principals may view or rotate scoped API keys."
            emptyState={{
              title: "No scoped API keys",
              description:
                "Create a least-privilege API key for CI/CD publishing or external automation.",
              actionLabel: readOnly ? undefined : "Create API Key",
              onAction: readOnly
                ? undefined
                : () => {
                    setCreateKeyOpen(true);
                  },
            }}
          >
            {(keys) => (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[42rem] border-collapse text-left text-sm">
                  <thead className="border-y border-border-subtle bg-surface-chrome text-xs font-bold uppercase tracking-wider text-text-muted">
                    <tr>
                      <th className="px-4 py-3">Key Name</th>
                      <th className="px-4 py-3">Prefix</th>
                      <th className="px-4 py-3">Scopes</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Last Used</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {keys.map((apiKey) => (
                      <tr key={apiKey.id}>
                        <td className="px-4 py-3 font-semibold text-text-primary">
                          {apiKey.name}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-text-muted">
                          {apiKey.prefix}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {apiKey.scopes.map((scope) => (
                              <Badge key={scope} variant="tonal">
                                {scope}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={apiKey.isRevoked ? "danger" : "success"}
                          >
                            {apiKey.isRevoked ? "Revoked" : "Active"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-text-muted tabular-nums">
                          {formatUtcDate(apiKey.lastUsedAtUtc)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={readOnly || apiKey.isRevoked}
                            aria-label={`Revoke ${apiKey.name}`}
                            onClick={() => {
                              handleRevokeKey(apiKey.id);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {apiKey.isRevoked ? "Revoked" : "Revoke"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </QueryView>
        </CardContent>
      </Card>

      {/* Invite Member Modal */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>
              Send an OIDC onboarding link. Members sign in via Keycloak and Duende BFF with no local password stored.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="invite-member-email"
                className="text-sm font-semibold text-text-primary"
              >
                Email address
              </label>
              <Input
                id="invite-member-email"
                type="email"
                placeholder="editor@inkypinky.tech"
                value={inviteEmail}
                onChange={(event) => {
                  setInviteEmail(event.target.value);
                }}
              />
            </div>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-text-primary">
              Assigned Role
              <select
                aria-label="Assigned Role"
                value={inviteRole}
                onChange={(event) => {
                  setInviteRole(event.target.value as RoleId);
                }}
                className="h-10 rounded-xl border border-border-subtle bg-surface-card px-3 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
              >
                <option value={RoleId.TenantAdmin}>TenantAdmin</option>
                <option value={RoleId.ContentEditor}>ContentEditor</option>
                <option value={RoleId.Viewer}>Viewer</option>
              </select>
            </label>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setInviteOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={inviteEmail.trim().length === 0}
              onClick={handleInviteSubmit}
            >
              Send Invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create API Key Modal */}
      <Dialog open={createKeyOpen} onOpenChange={setCreateKeyOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Create Scoped API Key</DialogTitle>
            <DialogDescription>
              Grant the minimum required scopes. Only an HMAC-SHA256 hash will be persisted on the server.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="api-key-label"
                className="text-sm font-semibold text-text-primary"
              >
                Key Label
              </label>
              <Input
                id="api-key-label"
                placeholder="GitHub Actions CI Publisher"
                value={keyName}
                onChange={(event) => {
                  setKeyName(event.target.value);
                }}
              />
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-text-primary">
                Scopes
              </span>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_SCOPES.map((scope) => {
                  const active = selectedScopes.includes(scope);
                  return (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => {
                        toggleScope(scope);
                      }}
                      className={`inline-flex h-8 cursor-pointer items-center rounded-pill border px-3 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                        active
                          ? "border-action-primary bg-action-primary text-action-primary-fg"
                          : "border-border-subtle bg-surface-chrome text-text-primary hover:bg-surface-muted"
                      }`}
                    >
                      {scope}
                    </button>
                  );
                })}
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateKeyOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={
                keyName.trim().length === 0 || selectedScopes.length === 0
              }
              onClick={handleCreateApiKey}
            >
              Generate Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* One-Time Plaintext Reveal Modal */}
      <Dialog
        open={revealedKey !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRevealedKey(null);
          }
        }}
      >
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Save your API key now</DialogTitle>
            <DialogDescription>
              This secret is shown only once. Inky Pinky Tech stores only the{" "}
              <code className="font-mono font-semibold">HMAC-SHA256</code> hash.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-status-warning/50 bg-status-warning-bg p-4 text-sm text-text-primary"
            >
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-status-warning"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold">Show-once secret warning</p>
                <p className="text-xs text-text-muted">
                  Copy this plaintext key to your secret manager before closing this dialog. After dismissal it cannot be recovered.
                </p>
              </div>
            </div>

            {revealedKey ? (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-text-muted">
                  {revealedKey.name} ({revealedKey.prefix})
                </span>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-code p-3 text-surface-canvas">
                  <code className="break-all font-mono text-xs">
                    {revealedKey.plaintext}
                  </code>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={handleCopyPlaintext}
                  >
                    {copiedSecret ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy key
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="primary"
              onClick={() => {
                setRevealedKey(null);
              }}
            >
              I have stored this key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
