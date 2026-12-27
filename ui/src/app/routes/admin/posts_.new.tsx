import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { PostEditorView } from "@/features/admin-posts/components/PostEditorView";
import { canEditContent, sessionQueryOptions } from "@/lib/auth";

export const Route = createFileRoute("/admin/posts_/new")({
  component: AdminNewPostRoute,
});

function AdminNewPostRoute() {
  const { data: session } = useQuery(sessionQueryOptions());
  const readOnly = session !== undefined && !canEditContent(session);
  return <PostEditorView readOnly={readOnly} />;
}
