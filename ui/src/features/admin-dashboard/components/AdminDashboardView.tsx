import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  FilePlus2,
  Mail,
  MessageSquare,
  Sparkles,
  Users,
} from "lucide-react";
import { $api } from "@/api/client";
import { QueryView } from "@/components/feedback/QueryView";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export const DateRangeOption = {
  SevenDays: "7D",
  ThirtyDays: "30D",
  NinetyDays: "90D",
} as const;

export type DateRangeOption =
  (typeof DateRangeOption)[keyof typeof DateRangeOption];

const DATE_RANGES: readonly DateRangeOption[] = ["7D", "30D", "90D"];

const RANGE_MULTIPLIER: Record<DateRangeOption, number> = {
  "7D": 1,
  "30D": 3.4,
  "90D": 8.6,
};

const WEEKLY_SERIES = [
  { label: "Mon", views: 42, quizzes: 14 },
  { label: "Tue", views: 58, quizzes: 22 },
  { label: "Wed", views: 65, quizzes: 27 },
  { label: "Thu", views: 51, quizzes: 19 },
  { label: "Fri", views: 79, quizzes: 33 },
  { label: "Sat", views: 62, quizzes: 24 },
  { label: "Sun", views: 88, quizzes: 41 },
];

const PIPELINE_STAGES = [
  { label: "Drafts in review", count: 4, tone: "accent" as const },
  { label: "Scheduled", count: 2, tone: "info" as const },
  { label: "Published (30D)", count: 9, tone: "success" as const },
];

export interface AdminDashboardViewProps {
  range: DateRangeOption;
  readOnly?: boolean;
}

export function AdminDashboardView({
  range,
  readOnly = false,
}: AdminDashboardViewProps) {
  const navigate = useNavigate();

  const dashboardQuery = useQuery(
    $api.queryOptions("get", "/api/v1/analytics/dashboard"),
  );

  const inquiriesQuery = useQuery(
    $api.queryOptions("get", "/api/v1/audience/inquiries"),
  );

  const handleRangeChange = (nextRange: DateRangeOption): void => {
    void navigate({
      to: "/admin",
      search: { range: nextRange },
    });
  };

  const multiplier = RANGE_MULTIPLIER[range];

  return (
    <div className="flex flex-col gap-6">
      {/* Header Toolbar + Date-Range Segmented Pill */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary">
            Dashboard &amp; Privacy Analytics
          </h2>
          <p className="text-sm text-text-muted">
            Zero-cookie, aggregated telemetry across publishing, quizzes, and CRM.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Analytics date range"
            className="inline-flex items-center gap-1 rounded-pill border border-border-subtle bg-surface-chrome p-1"
          >
            {DATE_RANGES.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={range === option}
                onClick={() => {
                  handleRangeChange(option);
                }}
                className={cn(
                  "h-8 cursor-pointer rounded-pill px-3.5 font-mono text-xs font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
                  range === option
                    ? "bg-action-primary text-action-primary-fg shadow-card"
                    : "text-text-muted hover:text-text-primary",
                )}
              >
                {option}
              </button>
            ))}
          </div>

          {readOnly ? null : (
            <Link
              to="/admin/posts/new"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-pill bg-action-primary px-5 text-sm font-semibold text-action-primary-fg shadow-card transition-colors hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              New post
            </Link>
          )}
        </div>
      </div>

      <QueryView
        isLoading={dashboardQuery.isLoading}
        isError={dashboardQuery.isError}
        error={dashboardQuery.error}
        data={dashboardQuery.data}
        onRetry={() => {
          void dashboardQuery.refetch();
        }}
        emptyState={{
          title: "No analytics recorded yet",
          description:
            "Publish an interactive post to start receiving privacy-safe reader metrics.",
        }}
      >
        {(data) => {
          const scaledViews = Math.round(data.totalViews * multiplier);
          const scaledReaders = Math.round(data.uniqueReaders * multiplier);
          const maxBar = Math.max(...WEEKLY_SERIES.map((d) => d.views));

          return (
            <div className="flex flex-col gap-6">
              {/* 4 KPI Cards (tabular-nums) */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardDescription>Total Views ({range})</CardDescription>
                      <BookOpen className="h-4 w-4 text-text-muted" aria-hidden="true" />
                    </div>
                    <CardTitle className="font-mono text-3xl font-extrabold tabular-nums">
                      {scaledViews.toLocaleString()}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-status-success">
                    +12.4% vs previous {range}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardDescription>Unique Readers</CardDescription>
                      <Users className="h-4 w-4 text-text-muted" aria-hidden="true" />
                    </div>
                    <CardTitle className="font-mono text-3xl font-extrabold tabular-nums">
                      {scaledReaders.toLocaleString()}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-text-muted">
                    Daily rotating salted hash
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardDescription>Confirmed Subscribers</CardDescription>
                      <Mail className="h-4 w-4 text-text-muted" aria-hidden="true" />
                    </div>
                    <CardTitle className="font-mono text-3xl font-extrabold tabular-nums">
                      {data.confirmedSubscribers.toLocaleString()}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-text-muted">
                    Double opt-in verified list
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardDescription>Open Inquiries</CardDescription>
                      <MessageSquare className="h-4 w-4 text-text-muted" aria-hidden="true" />
                    </div>
                    <CardTitle className="font-mono text-3xl font-extrabold tabular-nums">
                      {data.openInquiries.toLocaleString()}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-text-muted">
                    Active contact queue
                  </CardContent>
                </Card>
              </div>

              {/* Chart + Deep Navy Editorial Pipeline Card */}
              <div className="grid gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                  <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle>Traffic &amp; Quiz Engagement</CardTitle>
                      <CardDescription>
                        Daily reader sessions compared with completed interactive quizzes
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-pill bg-action-secondary" aria-hidden="true" />
                        Views
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-pill bg-action-primary" aria-hidden="true" />
                        Quizzes
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <svg
                      role="img"
                      aria-label={`Traffic and quiz engagement bar chart for ${range}`}
                      viewBox="0 0 560 180"
                      className="h-48 w-full"
                    >
                      {WEEKLY_SERIES.map((point, index) => {
                        const groupX = index * 78 + 20;
                        const viewHeight = Math.round((point.views / maxBar) * 130);
                        const quizHeight = Math.round((point.quizzes / maxBar) * 130);
                        return (
                          <g key={point.label} transform={`translate(${String(groupX)}, 0)`}>
                            <rect
                              x={0}
                              y={146 - viewHeight}
                              width={22}
                              height={viewHeight}
                              rx={6}
                              fill="var(--chart-1)"
                            />
                            <rect
                              x={26}
                              y={146 - quizHeight}
                              width={22}
                              height={quizHeight}
                              rx={6}
                              fill="var(--chart-2)"
                            />
                            <text
                              x={24}
                              y={168}
                              textAnchor="middle"
                              fontSize="11"
                              fill="var(--text-muted)"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {point.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </CardContent>
                </Card>

                {/* Deep Navy Editorial Pipeline Card */}
                <Card className="border-border-subtle bg-surface-code text-text-on-code shadow-raised">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="accent">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Editorial Pipeline
                      </Badge>
                    </div>
                    <CardTitle className="mt-2 text-text-on-code">
                      Publishing cadence
                    </CardTitle>
                    <CardDescription className="text-text-on-footer-muted">
                      Keep interactive guides shipping steadily across series.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    {PIPELINE_STAGES.map((stage) => (
                      <div
                        key={stage.label}
                        className="flex items-center justify-between gap-2 rounded-xl border border-text-on-footer-muted/20 px-3.5 py-2.5"
                      >
                        <span className="text-sm font-medium text-text-on-code">
                          {stage.label}
                        </span>
                        <Badge variant={stage.tone} className="font-mono tabular-nums">
                          {stage.count}
                        </Badge>
                      </div>
                    ))}
                    <Link
                      to="/admin/posts"
                      className="mt-2 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-pill bg-action-primary px-4 text-sm font-semibold text-action-primary-fg hover:bg-action-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
                    >
                      Open ledger
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </CardContent>
                </Card>
              </div>

              {/* Top Performing Posts Table + Recent CRM Activity Feed */}
              <div className="grid gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Top Performing Posts</CardTitle>
                    <CardDescription>
                      Ranked by views and average reading/quiz completion
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-border-subtle text-xs uppercase tracking-wide text-text-muted">
                          <th className="py-2.5 pr-4 font-semibold">Article</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Views</th>
                          <th className="py-2.5 pl-3 text-right font-semibold">Completion</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {data.topPosts.map((post) => (
                          <tr key={post.slug} className="hover:bg-surface-chrome/50">
                            <td className="max-w-xs py-3 pr-4">
                              <div className="truncate font-semibold text-text-primary">
                                {post.title}
                              </div>
                              <div className="truncate font-mono text-xs text-text-muted">
                                /posts/{post.slug}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right font-mono tabular-nums text-text-primary">
                              {Math.round(post.views * multiplier).toLocaleString()}
                            </td>
                            <td className="py-3 pl-3 text-right font-mono tabular-nums">
                              <Badge variant="success">
                                {Math.round(post.avgCompletionRate * 100)}%
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-text-muted" aria-hidden="true" />
                      <CardTitle>Recent CRM Activity</CardTitle>
                    </div>
                    <CardDescription>Latest contact inquiries</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    {inquiriesQuery.isLoading ? (
                      <div className="h-24 animate-pulse rounded-xl bg-surface-chrome" />
                    ) : inquiriesQuery.data && inquiriesQuery.data.length > 0 ? (
                      inquiriesQuery.data.slice(0, 4).map((inquiry) => (
                        <div
                          key={inquiry.id}
                          className="flex flex-col gap-1 rounded-xl border border-border-subtle bg-surface-chrome/40 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-text-primary">
                              {inquiry.name}
                            </span>
                            <Badge variant={inquiry.status === "New" ? "accent" : "tonal"}>
                              {inquiry.status}
                            </Badge>
                          </div>
                          <span className="truncate text-xs text-text-muted">
                            {inquiry.subject}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-text-muted">
                        No recent inquiries in queue.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          );
        }}
      </QueryView>
    </div>
  );
}
