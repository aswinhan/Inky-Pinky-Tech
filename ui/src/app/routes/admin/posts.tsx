import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { PostsLedgerView } from "@/features/admin-posts/components/PostsLedgerView";
import { canEditContent, sessionQueryOptions } from "@/lib/auth";

const postsSearchSchema = z
  .object({
    kind: z.enum(["posts", "pages"]).catch("posts"),
    status: z.enum(["Draft", "Scheduled", "Published", "Archived"]).optional(),
    search: z.string().optional(),
    seriesSlug: z.string().optional(),
    cursor: z.string().optional(),
  })
  .strip();

export const Route = createFileRoute("/admin/posts")({
  validateSearch: postsSearchSchema,
  component: AdminPostsRoute,
});

function AdminPostsRoute() {
  const filters = Route.useSearch();
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !canEditContent(session);
  return <PostsLedgerView filters={filters} readOnly={readOnly} />;
}
