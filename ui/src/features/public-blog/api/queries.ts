import { $api } from "@/api/client";
import type { components } from "@/api/generated/v1";

export type PostSummaryDto = components["schemas"]["PostSummaryDto"];
export type PublicPostDetailDto = components["schemas"]["PublicPostDetailDto"];
export type SeriesDto = components["schemas"]["SeriesDto"];
export type TagDto = components["schemas"]["TagDto"];
export type AnalyticsBeaconRequest = components["schemas"]["AnalyticsBeaconRequest"];

export function publicFeedQueryOptions(params: { tag?: string; series?: string; limit?: number }) {
  return $api.queryOptions("get", "/api/v1/discovery/feed", {
    params: {
      query: {
        tag: params.tag && params.tag !== "all" ? params.tag : undefined,
        series: params.series,
        limit: params.limit ?? 12,
      },
    },
  });
}

export function publicPostBySlugQueryOptions(slug: string) {
  return $api.queryOptions("get", "/api/v1/discovery/posts/{slug}", {
    params: {
      path: { slug },
    },
  });
}

export function publicSeriesQueryOptions() {
  return $api.queryOptions("get", "/api/v1/publishing/series", {});
}

export function publicTagsQueryOptions() {
  return $api.queryOptions("get", "/api/v1/publishing/tags", {});
}

export function formatPublishedDate(iso?: string | null): string {
  if (!iso) {
    return "Recently updated";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Recently updated";
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
