import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { SeriesCatalogView } from "@/features/public-blog/components/SeriesCatalogView";

const seriesSearchSchema = z.object({
  tag: z.string().optional().catch("all"),
});

export const Route = createFileRoute("/_public/series/")({
  validateSearch: (search) => seriesSearchSchema.parse(search),
  component: SeriesCatalogRoute,
});

function SeriesCatalogRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const activeTag = search.tag ?? "all";

  const handleTagChange = (tag: string): void => {
    void navigate({
      search: (prev) => ({
        ...prev,
        tag: tag === "all" ? undefined : tag,
      }),
    });
  };

  return <SeriesCatalogView activeTag={activeTag} onTagChange={handleTagChange} />;
}
