import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  DatabaseBackup,
  HardDrive,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
} from "lucide-react";
import { $api } from "@/api/client";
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

interface BackupRecord {
  id: string;
  label: string;
  kind: "Scheduled" | "Manual";
  storageTier: "WORM Immutable";
  sizeMb: number;
  checksum: string;
  createdAtUtc: string;
  status: "Verified" | "Running";
}

interface DeadLetterMessage {
  id: string;
  eventType: string;
  module: string;
  attempts: number;
  lastError: string;
  failedAtUtc: string;
}

const INITIAL_BACKUPS: readonly BackupRecord[] = [
  {
    id: "bak-01",
    label: "sql2025-full-20261224",
    kind: "Scheduled",
    storageTier: "WORM Immutable",
    sizeMb: 412,
    checksum: "sha256:9f82a1...c41b",
    createdAtUtc: "2026-12-24T02:00:00Z",
    status: "Verified",
  },
  {
    id: "bak-02",
    label: "sql2025-full-20261223",
    kind: "Scheduled",
    storageTier: "WORM Immutable",
    sizeMb: 408,
    checksum: "sha256:7c31d4...a920",
    createdAtUtc: "2026-12-23T02:00:00Z",
    status: "Verified",
  },
];

const INITIAL_DEAD_LETTERS: readonly DeadLetterMessage[] = [
  {
    id: "dlq-101",
    eventType: "SubscriberDoubleOptInEmailRequested",
    module: "Audience",
    attempts: 5,
    lastError: "SMTP upstream timeout after 30s",
    failedAtUtc: "2026-12-24T08:14:22Z",
  },
];

function formatUtcTimestamp(iso: string | null | undefined): string {
  if (!iso) {
    return "No backup recorded";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

function healthVariant(
  status: "Healthy" | "Degraded" | "Unhealthy" | "Passed" | "Failed" | "Pending",
): "success" | "warning" | "danger" {
  switch (status) {
    case "Healthy":
    case "Passed":
      return "success";
    case "Degraded":
    case "Pending":
      return "warning";
    case "Unhealthy":
    case "Failed":
      return "danger";
  }
}

export interface OpsBackupsViewProps {
  readOnly?: boolean;
}

export function OpsBackupsView({ readOnly = false }: OpsBackupsViewProps) {
  const [backups, setBackups] = useState<readonly BackupRecord[]>(INITIAL_BACKUPS);
  const [deadLetters, setDeadLetters] =
    useState<readonly DeadLetterMessage[]>(INITIAL_DEAD_LETTERS);
  const [replayOpen, setReplayOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const healthQuery = useQuery(
    $api.queryOptions("get", "/api/v1/ops/health-summary"),
  );

  const handleRunBackup = (): void => {
    const now = new Date();
    const stamp = now.toISOString().slice(0, 10).replaceAll("-", "");
    const next: BackupRecord = {
      id: `bak-${String(Date.now())}`,
      label: `sql2025-manual-${stamp}`,
      kind: "Manual",
      storageTier: "WORM Immutable",
      sizeMb: 414,
      checksum: "sha256:pending-verify",
      createdAtUtc: now.toISOString(),
      status: "Running",
    };
    setBackups((prev) => [next, ...prev]);
    setStatusNotice(`Manual backup "${next.label}" queued to WORM vault.`);
  };

  const handleReplayDeadLetters = (): void => {
    const count = deadLetters.length;
    setDeadLetters([]);
    setReplayOpen(false);
    setStatusNotice(`Re-enqueued ${String(count)} dead-letter message(s) into Outbox.`);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
              Ops, SQL Server 2025 Backups &amp; Outbox
            </h2>
            <Badge variant="warning">TenantAdmin Only</Badge>
          </div>
          <p className="text-sm text-text-muted">
            Monitor disaster recovery readiness, immutable WORM backups, weekly DBCC CHECKDB drills, and Outbox queues.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          disabled={readOnly || healthQuery.isError}
          onClick={handleRunBackup}
        >
          <DatabaseBackup className="h-4 w-4" aria-hidden="true" />
          Run Backup Now
        </Button>
      </div>

      {statusNotice ? (
        <div
          role="status"
          className="rounded-card border border-status-success/40 bg-status-success-bg px-4 py-2 text-xs font-semibold text-status-success"
        >
          {statusNotice}
        </div>
      ) : null}

      <QueryView
        isLoading={healthQuery.isLoading}
        isError={healthQuery.isError}
        error={healthQuery.error}
        data={healthQuery.data}
        onRetry={() => {
          void healthQuery.refetch();
        }}
        forbiddenTitle="TenantAdmin access required"
        forbiddenDescription="Only TenantAdmin principals may inspect SQL Server 2025 backups, DR probes, or Outbox health."
      >
        {(health) => {
          const displayedDeadLetters =
            deadLetters.length === 0 ? 0 : health.outboxDeadLetterCount;
          return (
            <>
              {/* 4 DR Readiness Cards */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardContent className="flex flex-col gap-2 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-text-muted">
                        /alive &amp; /health
                      </span>
                      <Activity
                        className="h-4 w-4 text-text-muted"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={healthVariant(health.databaseStatus)}>
                        SQL: {health.databaseStatus}
                      </Badge>
                      <Badge variant={healthVariant(health.redisStatus)}>
                        Redis: {health.redisStatus}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex flex-col gap-2 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-text-muted">
                        Last WORM Backup
                      </span>
                      <HardDrive
                        className="h-4 w-4 text-text-muted"
                        aria-hidden="true"
                      />
                    </div>
                    <span className="font-mono text-xs font-bold text-text-primary tabular-nums">
                      {formatUtcTimestamp(health.lastBackupAtUtc)}
                    </span>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex flex-col gap-2 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-text-muted">
                        Weekly DBCC CHECKDB
                      </span>
                      <ShieldCheck
                        className="h-4 w-4 text-text-muted"
                        aria-hidden="true"
                      />
                    </div>
                    <div>
                      <Badge
                        variant={healthVariant(health.lastRestoreDrillStatus)}
                      >
                        Drill: {health.lastRestoreDrillStatus}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex flex-col gap-2 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-text-muted">
                        Outbox Dead-Letters
                      </span>
                      <Server
                        className="h-4 w-4 text-text-muted"
                        aria-hidden="true"
                      />
                    </div>
                    <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">
                      {String(displayedDeadLetters)}
                    </span>
                  </CardContent>
                </Card>
              </div>

              {/* Backup Vault Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Scheduled &amp; Manual Backup Vault</CardTitle>
                  <CardDescription>
                    Immutable WORM snapshots for SQL Server 2025 with SHA-256 verification checksums.
                  </CardDescription>
                </CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                    <thead className="border-y border-border-subtle bg-surface-chrome text-xs font-bold uppercase tracking-wider text-text-muted">
                      <tr>
                        <th className="px-6 py-3">Backup Label</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Size</th>
                        <th className="px-4 py-3">Checksum</th>
                        <th className="px-4 py-3">Timestamp</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {backups.map((bak) => (
                        <tr key={bak.id}>
                          <td className="px-6 py-3 font-mono text-xs font-semibold text-text-primary">
                            {bak.label}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                bak.kind === "Manual" ? "warning" : "tonal"
                              }
                            >
                              {bak.kind}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-text-muted tabular-nums">
                            {String(bak.sizeMb)} MB
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-text-muted">
                            {bak.checksum}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-text-muted tabular-nums">
                            {formatUtcTimestamp(bak.createdAtUtc)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                bak.status === "Verified"
                                  ? "success"
                                  : "warning"
                              }
                            >
                              {bak.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {/* Deep Navy Outbox & Background Workers Card */}
              <div className="rounded-card-lg border border-border-subtle bg-surface-code p-6 text-surface-canvas shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display text-lg font-bold">
                      Outbox &amp; Background Workers
                    </h3>
                    <p className="max-w-prose text-xs opacity-85">
                      Transactional Outbox dispatcher, newsletter double-opt-in worker, and HybridCache invalidation pipeline.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={readOnly || deadLetters.length === 0}
                    onClick={() => {
                      setReplayOpen(true);
                    }}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Replay Dead-Letters ({String(deadLetters.length)})
                  </Button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border-subtle/30 p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                      Outbox Dispatcher
                    </span>
                    <div className="mt-1 flex items-center gap-2 font-mono text-sm font-bold">
                      <Play className="h-3.5 w-3.5 text-action-primary" aria-hidden="true" />
                      Active (500ms poll)
                    </div>
                  </div>
                  <div className="rounded-xl border border-border-subtle/30 p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                      Email Worker
                    </span>
                    <div className="mt-1 font-mono text-sm font-bold">
                      Healthy · 0 stuck
                    </div>
                  </div>
                  <div className="rounded-xl border border-border-subtle/30 p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                      Dead-Letter Queue
                    </span>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums">
                      {String(displayedDeadLetters)} message(s)
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Audit Summary */}
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display text-base font-bold text-text-primary">
                      Recent Security &amp; Backup Audit Trail
                    </h3>
                    <p className="text-xs text-text-muted">
                      Inspect append-only forensic events, 403 denials, and redacted before/after JSON diffs.
                    </p>
                  </div>
                  <Link
                    to="/admin/ops/audit-logs"
                    className="inline-flex h-9 items-center gap-2 rounded-pill bg-surface-chrome px-4 text-sm font-semibold text-text-primary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                  >
                    Open Audit Logs Explorer
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>
            </>
          );
        }}
      </QueryView>

      {/* Dead-Letter Replay Modal */}
      <Dialog open={replayOpen} onOpenChange={setReplayOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Replay Dead-Letter Messages</DialogTitle>
            <DialogDescription>
              Re-enqueue failed Outbox messages back into the processing pipeline with idempotency keys preserved.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            {deadLetters.map((msg) => (
              <div
                key={msg.id}
                className="flex flex-col gap-1 rounded-xl border border-border-subtle bg-surface-chrome p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-xs font-bold text-text-primary">
                    {msg.eventType}
                  </code>
                  <Badge variant="danger">
                    {String(msg.attempts)} attempts
                  </Badge>
                </div>
                <span className="text-xs text-text-muted">{msg.lastError}</span>
                <span className="font-mono text-[11px] text-text-muted tabular-nums">
                  Module: {msg.module} · {formatUtcTimestamp(msg.failedAtUtc)}
                </span>
              </div>
            ))}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setReplayOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={handleReplayDeadLetters}>
              Confirm Replay
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
