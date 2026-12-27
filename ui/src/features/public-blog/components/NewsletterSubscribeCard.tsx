import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Mail, Send } from "lucide-react";
import { $api } from "@/api/client";
import { applyValidationErrorsToForm, ApiProblemError } from "@/lib/problem-details";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";

const subscribeFormSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email address.").max(256),
    name: z.string().trim().max(100).optional(),
  })
  .strip();

export type SubscribeFormValues = z.infer<typeof subscribeFormSchema>;

export interface NewsletterSubscribeCardProps {
  className?: string;
  id?: string;
}

/**
 * Double Opt-In Newsletter Subscribe Card.
 * Validates with Zod `.strip()`, posts to `/api/v1/audience/subscribe`,
 * and binds RFC 9457 ProblemDetails validation errors to fields.
 */
export function NewsletterSubscribeCard({
  className,
  id = "newsletter-subscribe",
}: NewsletterSubscribeCardProps) {
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<SubscribeFormValues>({
    resolver: zodResolver(subscribeFormSchema),
    defaultValues: { email: "", name: "" },
  });

  const subscribeMutation = $api.useMutation("post", "/api/v1/audience/subscribe");

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    setConfirmationMessage(null);
    const cleaned = subscribeFormSchema.parse(values);
    try {
      const response = await subscribeMutation.mutateAsync({
        body: {
          email: cleaned.email,
          name: cleaned.name && cleaned.name.length > 0 ? cleaned.name : null,
        },
      });
      setConfirmationMessage(
        response.message || "Check your inbox to confirm your subscription.",
      );
      form.reset();
    } catch (err) {
      const applied = applyValidationErrorsToForm(err, form.setError);
      if (applied === 0) {
        if (err instanceof ApiProblemError) {
          setFormError(err.problem.detail ?? err.problem.title);
        } else {
          setFormError("Unable to subscribe right now. Please try again.");
        }
      }
    }
  });

  return (
    <section
      id={id}
      aria-labelledby="newsletter-heading"
      className={cn(
        "rounded-card-lg border border-border-subtle bg-surface-card p-6 shadow-card lg:p-8",
        className,
      )}
    >
      <div className="grid items-center gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-2 lg:col-span-7">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-pill bg-action-primary px-3 py-1 text-xs font-semibold text-action-primary-fg">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            Double Opt-In Newsletter
          </span>
          <h2
            id="newsletter-heading"
            className="font-display text-2xl font-extrabold tracking-tight text-text-primary lg:text-3xl"
          >
            One interactive architecture guide per week.
          </h2>
          <p className="max-w-xl text-sm text-text-muted sm:text-base">
            No fluff, no spam, no tracking pixels. Confirm via email and tweak topics
            or unsubscribe in one click anytime.
          </p>
        </div>

        <div className="lg:col-span-5">
          {confirmationMessage ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-3 rounded-xl border border-status-success/40 bg-status-success-bg p-4 text-text-primary"
            >
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-status-success"
                aria-hidden="true"
              />
              <div>
                <p className="font-display text-sm font-bold">Confirmation sent!</p>
                <p className="mt-0.5 text-sm">{confirmationMessage}</p>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                void onSubmit(event);
              }}
              noValidate
              className="flex flex-col gap-3"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="newsletter-name"
                  className="text-xs font-semibold text-text-primary"
                >
                  First name (optional)
                </label>
                <Input
                  id="newsletter-name"
                  type="text"
                  placeholder="Aswin"
                  autoComplete="given-name"
                  aria-invalid={Boolean(form.formState.errors.name)}
                  {...form.register("name")}
                />
                {form.formState.errors.name ? (
                  <p className="text-xs font-medium text-status-danger">
                    {form.formState.errors.name.message}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="newsletter-email"
                  className="text-xs font-semibold text-text-primary"
                >
                  Email address
                </label>
                <Input
                  id="newsletter-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  aria-invalid={Boolean(form.formState.errors.email)}
                  {...form.register("email")}
                />
                {form.formState.errors.email ? (
                  <p className="text-xs font-medium text-status-danger">
                    {form.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              {formError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-status-danger/40 bg-status-danger-bg px-3 py-2 text-xs font-semibold text-status-danger"
                >
                  {formError}
                </p>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={subscribeMutation.isPending}
                className="w-full"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {subscribeMutation.isPending ? "Sending..." : "Subscribe free"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
