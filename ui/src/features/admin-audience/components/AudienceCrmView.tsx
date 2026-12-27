import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  Download,
  Mail,
  MessageSquare,
  Search,
  ShieldAlert,
  StickyNote,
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
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type InquiryDto = components["schemas"]["ContactInquiryDto"];
type SubscriberDto = components["schemas"]["SubscriberDto"];
type SubscriberStatus = components["schemas"]["SubscriberStatus"];

type ExtendedInquiryStatus = InquiryDto["status"] | "Spam";

const INQUIRY_STATUS_OPTIONS: readonly ExtendedInquiryStatus[] = [
  "New",
  "Replied",
  "Closed",
  "Spam",
];

const SUBSCRIBER_FILTER_OPTIONS: readonly (SubscriberStatus | "All")[] = [
  "All",
  "Confirmed",
  "Pending",
  "Unsubscribed",
];

function getInquiryBadgeVariant(
  status: ExtendedInquiryStatus,
): "warning" | "success" | "tonal" | "danger" {
  switch (status) {
    case "New":
      return "warning";
    case "Replied":
      return "success";
    case "Spam":
      return "danger";
    case "Closed":
      return "tonal";
  }
}

function getSubscriberBadgeVariant(
  status: SubscriberStatus,
): "success" | "warning" | "tonal" {
  switch (status) {
    case "Confirmed":
      return "success";
    case "Pending":
      return "warning";
    case "Unsubscribed":
      return "tonal";
  }
}

function getLeadScoreMeta(score?: number): {
  label: string;
  variant: "danger" | "warning" | "tonal";
} {
  const safeScore = score ?? 0;
  if (safeScore >= 75) {
    return { label: `Score: ${String(safeScore)} • Hot`, variant: "danger" };
  }
  if (safeScore >= 40) {
    return { label: `Score: ${String(safeScore)} • Warm`, variant: "warning" };
  }
  return { label: `Score: ${String(safeScore)} • Cold`, variant: "tonal" };
}

function formatUtcDate(iso: string | null | undefined): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toISOString().slice(0, 10);
}

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\r\n]/.test(value);
  const escaped = value.replaceAll('"', '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

function triggerCsvExport(rows: readonly SubscriberDto[]): void {
  const header = ["Email", "Status", "Tags", "ConfirmedAtUtc", "CreatedAtUtc"];
  const lines = [
    header.join(","),
    ...rows.map((sub) =>
      [
        escapeCsvCell(sub.email),
        escapeCsvCell(sub.status),
        escapeCsvCell(sub.tags.join("; ")),
        escapeCsvCell(sub.confirmedAtUtc ?? ""),
        escapeCsvCell(sub.createdAtUtc),
      ].join(","),
    ),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "inky-pinky-subscribers.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

export interface AudienceCrmViewProps {
  readOnly?: boolean;
}

export function AudienceCrmView({ readOnly = false }: AudienceCrmViewProps) {
  const [selectedInquiryId, setSelectedInquiryId] = useState<string | null>(null);
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, ExtendedInquiryStatus>
  >({});
  const [internalNotes, setInternalNotes] = useState<Record<string, string>>({});
  const [noteDraft, setNoteDraft] = useState("");
  const [convertedEmails, setConvertedEmails] = useState<string[]>([]);

  const [subscriberSearch, setSubscriberSearch] = useState("");
  const [subscriberStatusFilter, setSubscriberStatusFilter] = useState<
    SubscriberStatus | "All"
  >("All");
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const inquiriesQuery = useQuery(
    $api.queryOptions("get", "/api/v1/audience/inquiries"),
  );

  const subscribersQuery = useQuery(
    $api.queryOptions("get", "/api/v1/audience/subscribers"),
  );

  const inquiries = inquiriesQuery.data ?? [];
  const subscribers = subscribersQuery.data?.items ?? [];

  const getEffectiveStatus = (inquiry: InquiryDto): ExtendedInquiryStatus =>
    statusOverrides[inquiry.id] ?? inquiry.status;

  const openInquiriesCount = inquiries.filter(
    (inq) => getEffectiveStatus(inq) === "New",
  ).length;
  const confirmedCount = subscribers.filter(
    (sub) => sub.status === "Confirmed",
  ).length;
  const pendingCount = subscribers.filter(
    (sub) => sub.status === "Pending",
  ).length;
  const unsubscribedCount = subscribers.filter(
    (sub) => sub.status === "Unsubscribed",
  ).length;

  const selectedInquiry =
    inquiries.find((inq) => inq.id === selectedInquiryId) ?? inquiries[0] ?? null;

  const filteredSubscribers = subscribers.filter((sub) => {
    const matchesStatus =
      subscriberStatusFilter === "All" || sub.status === subscriberStatusFilter;
    const query = subscriberSearch.trim().toLowerCase();
    const matchesQuery =
      query.length === 0 ||
      sub.email.toLowerCase().includes(query) ||
      sub.tags.some((tag) => tag.toLowerCase().includes(query));
    return matchesStatus && matchesQuery;
  });

  const handleStatusChange = (
    inquiryId: string,
    nextStatus: ExtendedInquiryStatus,
  ): void => {
    setStatusOverrides((prev) => ({ ...prev, [inquiryId]: nextStatus }));
  };

  const handleSaveNote = (inquiryId: string): void => {
    const trimmed = noteDraft.trim();
    if (!trimmed) {
      return;
    }
    setInternalNotes((prev) => {
      const existing = prev[inquiryId] ?? "";
      return {
        ...prev,
        [inquiryId]: existing ? `${existing}\n${trimmed}` : trimmed,
      };
    });
    setNoteDraft("");
  };

  const handleConvertToSubscriber = (email: string): void => {
    if (!convertedEmails.includes(email)) {
      setConvertedEmails((prev) => [...prev, email]);
    }
  };

  const handleExportCsv = (): void => {
    triggerCsvExport(filteredSubscribers);
    setExportMessage(
      `Exported ${String(filteredSubscribers.length)} subscriber record(s) to CSV.`,
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
            Audience CRM
          </h2>
          <p className="text-sm text-text-muted">
            Triage inbound contact leads, keep internal notes, and manage double opt-in newsletter subscribers.
          </p>
        </div>
        <Button
          variant="tonal"
          size="sm"
          onClick={handleExportCsv}
          disabled={filteredSubscribers.length === 0}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV
        </Button>
      </div>

      {exportMessage ? (
        <div
          role="status"
          className="rounded-card border border-status-success/40 bg-status-success-bg px-4 py-2 text-xs font-semibold text-status-success"
        >
          {exportMessage}
        </div>
      ) : null}

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-text-muted">
                Open Inquiries
              </span>
              <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">
                {String(openInquiriesCount)}
              </span>
            </div>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-pill bg-status-warning-bg text-status-warning">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-text-muted">
                Confirmed Double Opt-In
              </span>
              <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">
                {String(confirmedCount)}
              </span>
            </div>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-pill bg-status-success-bg text-status-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-text-muted">
                Pending Confirmation
              </span>
              <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">
                {String(pendingCount)}
              </span>
            </div>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-pill bg-surface-chrome text-text-primary">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-text-muted">
                Unsubscribed
              </span>
              <span className="font-mono text-2xl font-bold text-text-primary tabular-nums">
                {String(unsubscribedCount)}
              </span>
            </div>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-pill bg-surface-chrome text-text-muted">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Segmented Tabs */}
      <Tabs defaultValue="inquiries">
        <TabsList aria-label="Audience CRM views">
          <TabsTab value="inquiries">Contact Inquiries</TabsTab>
          <TabsTab value="subscribers">Newsletter Subscribers</TabsTab>
        </TabsList>

        <TabsPanel value="inquiries">
          <QueryView
            isLoading={inquiriesQuery.isLoading}
            isError={inquiriesQuery.isError}
            error={inquiriesQuery.error}
            data={inquiriesQuery.data}
            onRetry={() => {
              void inquiriesQuery.refetch();
            }}
            emptyState={{
              title: "No contact inquiries yet",
              description:
                "Inbound leads submitted from the public /contact form will appear in this inbox.",
            }}
          >
            {(items) => (
              <div className="grid gap-4 lg:grid-cols-[minmax(18rem,24rem)_1fr]">
                {/* Master list */}
                <Card className="h-fit">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Lead Inbox</CardTitle>
                    <CardDescription>
                      {String(items.length)} message(s) in queue
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2 pt-0">
                    {items.map((inquiry) => {
                      const effectiveStatus = getEffectiveStatus(inquiry);
                      const isSelected = selectedInquiry?.id === inquiry.id;
                      return (
                        <button
                          key={inquiry.id}
                          type="button"
                          onClick={() => {
                            setSelectedInquiryId(inquiry.id);
                          }}
                          className={`flex w-full cursor-pointer flex-col gap-1 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                            isSelected
                              ? "border-action-primary bg-surface-chrome"
                              : "border-border-subtle bg-surface-card hover:bg-surface-muted"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-text-primary">
                              {inquiry.name}
                            </span>
                            <Badge variant={getInquiryBadgeVariant(effectiveStatus)}>
                              {effectiveStatus}
                            </Badge>
                          </div>
                          <span className="truncate text-xs font-medium text-text-primary">
                            {inquiry.subject}
                          </span>
                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            {typeof inquiry.leadScore === "number" ? (
                              <Badge
                                variant={getLeadScoreMeta(inquiry.leadScore).variant}
                                className="font-mono tabular-nums"
                              >
                                {getLeadScoreMeta(inquiry.leadScore).label}
                              </Badge>
                            ) : null}
                            {inquiry.company ? (
                              <Badge variant="tonal">{inquiry.company}</Badge>
                            ) : null}
                          </div>
                          <span className="truncate font-mono text-[11px] text-text-muted tabular-nums">
                            {formatUtcDate(inquiry.createdAtUtc)}
                          </span>
                        </button>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* Detail pane */}
                {selectedInquiry ? (
                  <Card>
                    <CardHeader>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-col gap-1">
                          <CardTitle>{selectedInquiry.subject}</CardTitle>
                          <CardDescription className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-text-primary">
                              {selectedInquiry.name}
                            </span>
                            <span>&lt;{selectedInquiry.email}&gt;</span>
                            <span className="font-mono text-xs tabular-nums">
                              · {formatUtcDate(selectedInquiry.createdAtUtc)}
                            </span>
                          </CardDescription>
                        </div>
                        <Badge
                          variant={getInquiryBadgeVariant(
                            getEffectiveStatus(selectedInquiry),
                          )}
                        >
                          {getEffectiveStatus(selectedInquiry)}
                        </Badge>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {typeof selectedInquiry.leadScore === "number" ? (
                          <Badge
                            variant={getLeadScoreMeta(selectedInquiry.leadScore).variant}
                            className="font-mono tabular-nums"
                          >
                            {getLeadScoreMeta(selectedInquiry.leadScore).label}
                          </Badge>
                        ) : null}
                        {selectedInquiry.company || selectedInquiry.jobTitle ? (
                          <Badge variant="tonal">
                            {[selectedInquiry.jobTitle, selectedInquiry.company]
                              .filter(Boolean)
                              .join(" @ ")}
                          </Badge>
                        ) : null}
                        {selectedInquiry.originPostSlug ? (
                          <Badge variant="info" className="font-mono">
                            Origin: {selectedInquiry.originPostSlug}
                          </Badge>
                        ) : null}
                        {selectedInquiry.utmSource ? (
                          <Badge variant="tonal" className="font-mono">
                            UTM: {selectedInquiry.utmSource}
                            {selectedInquiry.utmMedium ? `/${selectedInquiry.utmMedium}` : ""}
                          </Badge>
                        ) : null}
                        {(selectedInquiry.autoTags ?? []).map((tag) => (
                          <Badge key={tag} variant="accent">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-5">
                      <div className="rounded-xl border border-border-subtle bg-surface-canvas p-4 text-sm leading-relaxed text-text-primary whitespace-pre-wrap">
                        {selectedInquiry.message}
                      </div>

                      {/* Workflow transitions */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div
                          className="flex flex-wrap items-center gap-2"
                          role="group"
                          aria-label="Inquiry status workflow"
                        >
                          {INQUIRY_STATUS_OPTIONS.map((statusOption) => {
                            const active =
                              getEffectiveStatus(selectedInquiry) ===
                              statusOption;
                            return (
                              <Button
                                key={statusOption}
                                size="sm"
                                variant={active ? "primary" : "outline"}
                                disabled={readOnly}
                                onClick={() => {
                                  handleStatusChange(
                                    selectedInquiry.id,
                                    statusOption,
                                  );
                                }}
                              >
                                {statusOption === "Spam" ? (
                                  <ShieldAlert
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                ) : null}
                                {statusOption}
                              </Button>
                            );
                          })}
                        </div>

                        <Button
                          size="sm"
                          variant="tonal"
                          disabled={
                            readOnly ||
                            convertedEmails.includes(selectedInquiry.email)
                          }
                          onClick={() => {
                            handleConvertToSubscriber(selectedInquiry.email);
                          }}
                        >
                          <UserPlus className="h-4 w-4" aria-hidden="true" />
                          {convertedEmails.includes(selectedInquiry.email)
                            ? "Added to Pending Opt-In"
                            : "Convert to Subscriber"}
                        </Button>
                      </div>

                      {/* Internal notes */}
                      <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
                          <StickyNote
                            className="h-4 w-4 text-text-muted"
                            aria-hidden="true"
                          />
                          Internal Notes
                        </div>
                        {internalNotes[selectedInquiry.id] ? (
                          <div className="rounded-xl border border-border-subtle bg-surface-chrome p-3 font-mono text-xs text-text-primary whitespace-pre-wrap">
                            {internalNotes[selectedInquiry.id]}
                          </div>
                        ) : (
                          <p className="text-xs text-text-muted">
                            No internal notes yet. Notes are visible only to team members.
                          </p>
                        )}
                        {!readOnly ? (
                          <div className="flex flex-col gap-2">
                            <Textarea
                              aria-label="Internal note"
                              placeholder="Add follow-up context or triage decision..."
                              value={noteDraft}
                              onChange={(event) => {
                                setNoteDraft(event.target.value);
                              }}
                              rows={3}
                            />
                            <div className="flex justify-end">
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={noteDraft.trim().length === 0}
                                onClick={() => {
                                  handleSaveNote(selectedInquiry.id);
                                }}
                              >
                                Save note
                              </Button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                ) : null}
              </div>
            )}
          </QueryView>
        </TabsPanel>

        <TabsPanel value="subscribers">
          <div className="flex flex-col gap-4">
            {/* Filter bar */}
            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="relative min-w-[14rem] flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <Input
                    aria-label="Search subscribers"
                    placeholder="Filter by email or tag..."
                    className="pl-9"
                    value={subscriberSearch}
                    onChange={(event) => {
                      setSubscriberSearch(event.target.value);
                    }}
                  />
                </div>
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label="Filter subscribers by status"
                >
                  {SUBSCRIBER_FILTER_OPTIONS.map((option) => (
                    <Button
                      key={option}
                      size="sm"
                      variant={
                        subscriberStatusFilter === option
                          ? "primary"
                          : "outline"
                      }
                      onClick={() => {
                        setSubscriberStatusFilter(option);
                      }}
                    >
                      {option}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <QueryView
              isLoading={subscribersQuery.isLoading}
              isError={subscribersQuery.isError}
              error={subscribersQuery.error}
              data={subscribersQuery.data}
              isEmpty={(payload) => payload.items.length === 0}
              onRetry={() => {
                void subscribersQuery.refetch();
              }}
              emptyState={{
                title: "No subscribers yet",
                description:
                  "Double opt-in newsletter sign-ups from the public blog will appear here.",
              }}
            >
              {() => (
                <Card>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                      <thead className="border-b border-border-subtle bg-surface-chrome text-xs font-bold uppercase tracking-wider text-text-muted">
                        <tr>
                          <th className="px-4 py-3">Subscriber</th>
                          <th className="px-4 py-3">Lead Score</th>
                          <th className="px-4 py-3">Attribution</th>
                          <th className="px-4 py-3">Double Opt-In</th>
                          <th className="px-4 py-3">Tags &amp; Auto-Tags</th>
                          <th className="px-4 py-3">Confirmed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {filteredSubscribers.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-4 py-8 text-center text-sm text-text-muted"
                            >
                              No subscribers match your current search or filter.
                            </td>
                          </tr>
                        ) : (
                          filteredSubscribers.map((sub) => (
                            <tr
                              key={sub.id}
                              className="hover:bg-surface-muted/60"
                            >
                              <td className="px-4 py-3">
                                <div className="flex flex-col gap-0.5">
                                  <div className="flex items-center gap-2">
                                    <Mail
                                      className="h-4 w-4 shrink-0 text-text-muted"
                                      aria-hidden="true"
                                    />
                                    <span className="truncate font-medium text-text-primary">
                                      {sub.email}
                                    </span>
                                  </div>
                                  {sub.company || sub.jobTitle ? (
                                    <span className="pl-6 text-xs text-text-muted">
                                      {[sub.jobTitle, sub.company]
                                        .filter(Boolean)
                                        .join(" @ ")}
                                    </span>
                                  ) : null}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                {typeof sub.leadScore === "number" ? (
                                  <Badge
                                    variant={getLeadScoreMeta(sub.leadScore).variant}
                                    className="font-mono tabular-nums"
                                  >
                                    {getLeadScoreMeta(sub.leadScore).label}
                                  </Badge>
                                ) : (
                                  <span className="text-xs text-text-muted">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1">
                                  {sub.originPostSlug ? (
                                    <Badge variant="info" className="font-mono">
                                      {sub.originPostSlug}
                                    </Badge>
                                  ) : null}
                                  {sub.utmSource ? (
                                    <Badge variant="tonal" className="font-mono">
                                      UTM: {sub.utmSource}
                                      {sub.utmMedium ? `/${sub.utmMedium}` : ""}
                                    </Badge>
                                  ) : null}
                                  {!sub.originPostSlug && !sub.utmSource ? (
                                    <span className="text-xs text-text-muted">—</span>
                                  ) : null}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <Badge
                                  variant={getSubscriberBadgeVariant(sub.status)}
                                >
                                  {sub.status}
                                </Badge>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1">
                                  {sub.tags.map((tag) => (
                                    <Badge key={tag} variant="tonal">
                                      {tag}
                                    </Badge>
                                  ))}
                                  {(sub.autoTags ?? []).map((autoTag) => (
                                    <Badge key={`auto-${autoTag}`} variant="accent">
                                      #{autoTag}
                                    </Badge>
                                  ))}
                                  {sub.tags.length === 0 &&
                                  (sub.autoTags ?? []).length === 0 ? (
                                    <span className="text-xs text-text-muted">
                                      —
                                    </span>
                                  ) : null}
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-text-muted tabular-nums">
                                {formatUtcDate(sub.confirmedAtUtc)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </QueryView>
          </div>
        </TabsPanel>
      </Tabs>
    </div>
  );
}
