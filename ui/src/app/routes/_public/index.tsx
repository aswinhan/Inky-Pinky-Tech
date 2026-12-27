import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { HomeFeedView } from "@/features/public-blog/components/HomeFeedView";

const homeSearchSchema = z.object({
  tag: z.string().optional().catch("all"),
});

export const Route = createFileRoute("/_public/")({
  validateSearch: (search) => homeSearchSchema.parse(search),
  component: HomeFeedRoute,
});

function HomeFeedRoute() {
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

  return <HomeFeedView activeTag={activeTag} onTagChange={handleTagChange} />;
}
