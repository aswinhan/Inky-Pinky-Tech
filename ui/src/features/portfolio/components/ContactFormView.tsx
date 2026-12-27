import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Mail, Send } from "lucide-react";
import { $api } from "@/api/client";
import { ApiProblemError, applyValidationErrorsToForm } from "@/lib/problem-details";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { contactFormSchema, type ContactFormValues } from "../data/contact-schema";

/**
 * Page 4 — Contact & Lead Inquiry Form (`/contact`).
 * Wired to `$api` POST `/api/v1/audience/inquiries` with Zod `.strip()`
 * and `applyValidationErrorsToForm` for RFC 9457 ProblemDetails field binding.
 */
export function ContactFormView() {
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
  });

  const inquiryMutation = $api.useMutation("post", "/api/v1/audience/inquiries");

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    setSubmitted(false);
    const stripped = contactFormSchema.parse(values);

    try {
      await inquiryMutation.mutateAsync({
        body: stripped,
      });
      setSubmitted(true);
      form.reset();
    } catch (err) {
      const applied = applyValidationErrorsToForm(err, form.setError);
      if (applied === 0) {
        if (err instanceof ApiProblemError) {
          setFormError(err.problem.detail ?? err.problem.title);
        } else {
          setFormError("Unable to send inquiry right now. Please try again.");
        }
      }
    }
  });

  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-5">
        <Badge variant="accent" className="w-fit">
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          Contact
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary lg:text-4xl">
          Start a conversation
        </h1>
        <p className="text-base leading-relaxed text-text-muted">
          Questions about Clean Slice architecture, speaking requests, or feedback on
          an interactive guide? Send a note directly to the inbox.
        </p>
        <Card className="bg-surface-code text-text-on-code">
          <CardContent className="flex flex-col gap-2 p-5">
            <p className="font-mono text-xs uppercase tracking-wide text-action-primary">
              Security Note
            </p>
            <p className="text-sm text-text-on-footer-muted">
              Payloads are strictly validated with Zod `.strip()` on the client and
              `UnmappedMemberHandling = Disallow` on the .NET 10 API.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Send an Inquiry</CardTitle>
          <CardDescription>All fields are required.</CardDescription>
        </CardHeader>
        <CardContent>
          {submitted ? (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col items-start gap-3 rounded-xl border border-status-success/40 bg-status-success-bg p-5 text-text-primary"
            >
              <CheckCircle2
                className="h-6 w-6 text-status-success"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-lg font-bold">Message received!</h2>
                <p className="mt-1 text-sm">
                  Thanks for reaching out. Your inquiry has been queued safely.
                </p>
              </div>
              <Button
                variant="tonal"
                size="sm"
                onClick={() => {
                  setSubmitted(false);
                }}
              >
                Send another message
              </Button>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                void onSubmit(event);
              }}
              noValidate
              className="flex flex-col gap-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-name"
                    className="text-xs font-semibold text-text-primary"
                  >
                    Name
                  </label>
                  <Input
                    id="contact-name"
                    type="text"
                    placeholder="Ada Lovelace"
                    aria-invalid={Boolean(form.formState.errors.name)}
                    {...form.register("name")}
                  />
                  {form.formState.errors.name ? (
                    <p
                      role="alert"
                      className="text-xs font-medium text-status-danger"
                    >
                      {form.formState.errors.name.message}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-email"
                    className="text-xs font-semibold text-text-primary"
                  >
                    Email
                  </label>
                  <Input
                    id="contact-email"
                    type="email"
                    placeholder="ada@example.com"
                    aria-invalid={Boolean(form.formState.errors.email)}
                    {...form.register("email")}
                  />
                  {form.formState.errors.email ? (
                    <p
                      role="alert"
                      className="text-xs font-medium text-status-danger"
                    >
                      {form.formState.errors.email.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-subject"
                  className="text-xs font-semibold text-text-primary"
                >
                  Subject
                </label>
                <Input
                  id="contact-subject"
                  type="text"
                  placeholder="Architecture review or speaking inquiry"
                  aria-invalid={Boolean(form.formState.errors.subject)}
                  {...form.register("subject")}
                />
                {form.formState.errors.subject ? (
                  <p
                    role="alert"
                    className="text-xs font-medium text-status-danger"
                  >
                    {form.formState.errors.subject.message}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-message"
                  className="text-xs font-semibold text-text-primary"
                >
                  Message
                </label>
                <Textarea
                  id="contact-message"
                  placeholder="Tell me what you're building or asking about..."
                  aria-invalid={Boolean(form.formState.errors.message)}
                  {...form.register("message")}
                />
                {form.formState.errors.message ? (
                  <p
                    role="alert"
                    className="text-xs font-medium text-status-danger"
                  >
                    {form.formState.errors.message.message}
                  </p>
                ) : null}
              </div>

              {formError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-status-danger/40 bg-status-danger-bg px-3.5 py-2.5 text-xs font-semibold text-status-danger"
                >
                  {formError}
                </p>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={inquiryMutation.isPending}
                className="w-full sm:w-fit"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {inquiryMutation.isPending ? "Sending..." : "Send inquiry"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
