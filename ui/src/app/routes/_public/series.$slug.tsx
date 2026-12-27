import { createFileRoute } from "@tanstack/react-router";
import { SeriesDetailView } from "@/features/public-blog/components/SeriesDetailView";

export const Route = createFileRoute("/_public/series/$slug")({
  component: SeriesDetailRoute,
});

function SeriesDetailRoute() {
  const { slug } = Route.useParams();
  return <SeriesDetailView slug={slug} />;
}
