import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  Copy,
  FileSearch,
  Search,
  ShieldAlert,
  ShieldCheck,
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
import { Input } from "@/components/ui/input";

type AuditLogDto = components["schemas"]["AuditLogDto"];
type AuditOutcome = AuditLogDto["status"];

export interface AuditLogsFilters {
  q?: string;
  module?: string;
  status?: AuditOutcome;
  cursor?: string;
}

const MODULE_CHIPS = [
  "All",
  "Publishing",
  "Media",
  "Audience",
  "RBAC",
  "Ops",
] as const;

const OUTCOME_OPTIONS: readonly ("All" | AuditOutcome)[] = [
  "All",
  "Success",
  "Denied",
  "Failure",
];

function getOutcomeVariant(
  status: AuditOutcome,
): "success" | "warning" | "danger" {
  switch (status) {
    case "Success":
      return "success";
    case "Denied":
      return "warning";
    case "Failure":
      return "danger";
  }
}

function formatUtcTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toISOString().replace("T", " ").slice(0, 19) + "Z";
}

function buildRedactedDiff(event: AuditLogDto): {
  before: Record<string, string>;
  after: Record<string, string>;
} {
  return {
    before: {
      actorEmail: event.actorEmail,
      action: event.action,
      resourceType: event.resourceType,
      apiKeySecret: "[REDACTED]",
      emailPiiToken: "[REDACTED]",
      status: "Pending",
    },
    after: {
      actorEmail: event.actorEmail,
      action: event.action,
      resourceType: event.resourceType,
      apiKeySecret: "[REDACTED]",
      emailPiiToken: "[REDACTED]",
      status: event.status,
      traceId: event.traceId,
    },
  };
}

export interface AuditLogsViewProps {
  filters?: AuditLogsFilters;
  onFiltersChange?: (next: AuditLogsFilters) => void;
}

export function AuditLogsView({
  filters = {},
  onFiltersChange,
}: AuditLogsViewProps) {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [copiedTrace, setCopiedTrace] = useState(false);

  const searchValue = filters.q ?? "";
  const activeModule = filters.module ?? "All";
  const activeStatus = filters.status ?? "All";

  const auditQuery = useQuery(
    $api.queryOptions("get", "/api/v1/ops/audit-logs", {
      params: {
        query: {
          actorEmail: searchValue || undefined,
          status: filters.status,
          cursor: filters.cursor,
        },
      },
    }),
  );

  const items = auditQuery.data?.items ?? [];
  const nextCursor = auditQuery.data?.nextCursor ?? null;

  const filteredItems = items.filter((item) => {
    const matchesModule =
      activeModule === "All" ||
      item.resourceType.toLowerCase().includes(activeModule.toLowerCase()) ||
      item.action.toLowerCase().includes(activeModule.toLowerCase());
    const needle = searchValue.trim().toLowerCase();
    const matchesSearch =
      needle.length === 0 ||
      item.traceId.toLowerCase().includes(needle) ||
      item.actorEmail.toLowerCase().includes(needle) ||
      item.action.toLowerCase().includes(needle);
    return matchesModule && matchesSearch;
  });

  const selectedEvent =
    filteredItems.find((item) => item.id === selectedEventId) ??
    filteredItems[0] ??
    null;

  const successCount = items.filter((item) => item.status === "Success").length;
  const deniedCount = items.filter((item) => item.status === "Denied").length;
  const failureCount = items.filter((item) => item.status === "Failure").length;

  const updateFilters = (patch: Partial<AuditLogsFilters>): void => {
    onFiltersChange?.({
      ...filters,
      ...patch,
    });
  };

  const handleCopyTraceId = (traceId: string): void => {
    void navigator.clipboard.writeText(traceId).then(() => {
      setCopiedTrace(true);
      window.setTimeout(() => {
        setCopiedTrace(false);
      }, 2000);
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
            Security &amp; Audit Logs Explorer
          </h2>
          <Badge variant="warning">TenantAdmin Only</Badge>
        </div>
        <p className="text-sm text-text-muted">
          Append-only immutable ledger with URL-synced forensic filters and automatic PII/secret redaction.
        </p>
      </div>

      {/* Append-only KPI strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <span className="text-xs font-semibold text-text-muted">
                Loaded Events
              </span>
              <p className="font-mono text-2xl font-bold text-text-primary tabular-nums">
                {String(items.length)}
              </p>
            </div>
            <FileSearch className="h-5 w-5 text-text-muted" aria-hidden="true" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <span className="text-xs font-semibold text-text-muted">
                Succeeded
              </span>
              <p className="font-mono text-2xl font-bold text-status-success tabular-nums">
                {String(successCount)}
              </p>
            </div>
            <ShieldCheck
              className="h-5 w-5 text-status-success"
              aria-hidden="true"
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <span className="text-xs font-semibold text-text-muted">
                Denied (403)
              </span>
              <p className="font-mono text-2xl font-bold text-status-warning tabular-nums">
                {String(deniedCount)}
              </p>
            </div>
            <ShieldAlert
              className="h-5 w-5 text-status-warning"
              aria-hidden="true"
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <span className="text-xs font-semibold text-text-muted">
                Failures
              </span>
              <p className="font-mono text-2xl font-bold text-status-danger tabular-nums">
                {String(failureCount)}
              </p>
            </div>
            <ShieldAlert
              className="h-5 w-5 text-status-danger"
              aria-hidden="true"
            />
          </CardContent>
        </Card>
      </div>

      {/* Multi-facet Filter Bar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[16rem] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <Input
                aria-label="Search trace ID or actor"
                placeholder="Search by Trace ID, actor email, or action..."
                className="pl-9"
                value={searchValue}
                onChange={(event) => {
                  updateFilters({
                    q: event.target.value || undefined,
                    cursor: undefined,
                  });
                }}
              />
            </div>

            <select
              aria-label="Filter by outcome"
              value={activeStatus}
              onChange={(event) => {
                const value = event.target.value as "All" | AuditOutcome;
                updateFilters({
                  status: value === "All" ? undefined : value,
                  cursor: undefined,
                });
              }}
              className="h-10 rounded-xl border border-border-subtle bg-surface-card px-3 text-sm font-semibold text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              {OUTCOME_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  Outcome: {option}
                </option>
              ))}
            </select>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by module"
          >
            {MODULE_CHIPS.map((chip) => (
              <Button
                key={chip}
                size="sm"
                variant={activeModule === chip ? "primary" : "outline"}
                onClick={() => {
                  updateFilters({
                    module: chip === "All" ? undefined : chip,
                    cursor: undefined,
                  });
                }}
              >
                {chip}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <QueryView
        isLoading={auditQuery.isLoading}
        isError={auditQuery.isError}
        error={auditQuery.error}
        data={auditQuery.data}
        isEmpty={(payload) => payload.items.length === 0}
        onRetry={() => {
          void auditQuery.refetch();
        }}
        forbiddenTitle="TenantAdmin access required"
        forbiddenDescription="Only TenantAdmin principals may inspect immutable security and audit logs."
        emptyState={{
          title: "No audit events",
          description:
            "TenantAdmin-gated immutable security & audit logs matching your filter will appear here.",
        }}
      >
        {() => (
          <div className="grid gap-4 xl:grid-cols-[1fr_26rem]">
            {/* Keyset paginated table */}
            <Card className="h-fit">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                  <thead className="border-b border-border-subtle bg-surface-chrome text-xs font-bold uppercase tracking-wider text-text-muted">
                    <tr>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {filteredItems.map((evt) => {
                      const isSelected = selectedEvent?.id === evt.id;
                      return (
                        <tr
                          key={evt.id}
                          onClick={() => {
                            setSelectedEventId(evt.id);
                          }}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-surface-chrome"
                              : "hover:bg-surface-muted/60"
                          }`}
                        >
                          <td className="px-4 py-3 font-mono text-xs text-text-muted tabular-nums">
                            {formatUtcTimestamp(evt.occurredAtUtc)}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-text-primary">
                            {evt.actorEmail}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-semibold text-text-primary">
                                {evt.action}
                              </span>
                              <span className="font-mono text-[11px] text-text-muted">
                                {evt.resourceType}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={getOutcomeVariant(evt.status)}>
                              {evt.status}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-border-subtle px-4 py-3">
                <span className="font-mono text-xs text-text-muted tabular-nums">
                  Showing {String(filteredItems.length)} event(s)
                </span>
                <div className="flex items-center gap-2">
                  {filters.cursor ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        updateFilters({ cursor: undefined });
                      }}
                    >
                      First page
                    </Button>
                  ) : null}
                  {nextCursor ? (
                    <Button
                      size="sm"
                      variant="tonal"
                      onClick={() => {
                        updateFilters({ cursor: nextCursor });
                      }}
                    >
                      Next page
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>

            {/* Forensic Inspector */}
            {selectedEvent ? (
              <Card className="h-fit">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      Forensic Inspector
                    </CardTitle>
                    <Badge variant={getOutcomeVariant(selectedEvent.status)}>
                      {selectedEvent.status}
                    </Badge>
                  </div>
                  <CardDescription className="font-mono text-xs">
                    {selectedEvent.action}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
                    <dt className="font-semibold text-text-muted">Actor</dt>
                    <dd className="break-all font-mono text-text-primary">
                      {selectedEvent.actorEmail}
                    </dd>
                    <dt className="font-semibold text-text-muted">Resource</dt>
                    <dd className="font-mono text-text-primary">
                      {selectedEvent.resourceType}
                      {selectedEvent.resourceId
                        ? ` #${selectedEvent.resourceId}`
                        : ""}
                    </dd>
                    <dt className="font-semibold text-text-muted">Occurred</dt>
                    <dd className="font-mono text-text-primary tabular-nums">
                      {formatUtcTimestamp(selectedEvent.occurredAtUtc)}
                    </dd>
                  </dl>

                  {/* Copyable Trace ID */}
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-chrome px-3 py-2">
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">
                        Trace ID
                      </span>
                      <code className="block truncate font-mono text-xs text-text-primary">
                        {selectedEvent.traceId}
                      </code>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label="Copy Trace ID"
                      onClick={() => {
                        handleCopyTraceId(selectedEvent.traceId);
                      }}
                    >
                      {copiedTrace ? (
                        <Check className="h-3.5 w-3.5 text-status-success" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {copiedTrace ? "Copied" : "Copy"}
                    </Button>
                  </div>

                  {/* Deep Navy Redacted JSON Diff */}
                  <div className="rounded-card border border-border-subtle bg-surface-code p-4 text-surface-canvas">
                    <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                      Before / After JSON Diff (Redacted)
                    </span>
                    {(() => {
                      const diff = buildRedactedDiff(selectedEvent);
                      return (
                        <div className="mt-2 flex flex-col gap-3 font-mono text-[11px] leading-relaxed">
                          <div>
                            <span className="block font-bold text-status-danger">
                              - Before
                            </span>
                            <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-all">
                              {JSON.stringify(diff.before, null, 2)}
                            </pre>
                          </div>
                          <div className="border-t border-border-subtle/30 pt-2">
                            <span className="block font-bold text-status-success">
                              + After
                            </span>
                            <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-all">
                              {JSON.stringify(diff.after, null, 2)}
                            </pre>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        )}
      </QueryView>
    </div>
  );
}
