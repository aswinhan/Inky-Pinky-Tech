import { createFileRoute } from "@tanstack/react-router";
import { ContactFormView } from "@/features/portfolio/components/ContactFormView";

export const Route = createFileRoute("/_public/contact")({
  component: ContactFormView,
});
