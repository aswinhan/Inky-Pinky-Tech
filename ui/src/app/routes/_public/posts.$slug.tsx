import { createFileRoute } from "@tanstack/react-router";
import { PostDetailView } from "@/features/public-blog/components/PostDetailView";

export const Route = createFileRoute("/_public/posts/$slug")({
  component: PostDetailRoute,
});

function PostDetailRoute() {
  const { slug } = Route.useParams();
  return <PostDetailView slug={slug} />;
}
