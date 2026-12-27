import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { PublicShellLayout } from "@/components/layout/PublicShellLayout";
import { CommandPaletteDialog } from "@/features/command-palette/components/CommandPaletteDialog";

export const Route = createFileRoute("/_public")({
  component: PublicLayoutRoute,
});

function PublicLayoutRoute() {
  const navigate = useNavigate();

  const handleOpenSubscribe = (): void => {
    const target = document.getElementById("newsletter-subscribe");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
      return;
    }
    void navigate({ to: "/contact" });
  };

  return (
    <PublicShellLayout onOpenSubscribe={handleOpenSubscribe}>
      <Outlet />
      <CommandPaletteDialog />
    </PublicShellLayout>
  );
}
