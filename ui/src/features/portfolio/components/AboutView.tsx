import { Link } from "@tanstack/react-router";
import { ArrowRight, Code2, Sparkles, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AUTHOR_METRICS } from "../data/portfolio-content";

/**
 * Page 4 — About View (`/about`).
 * Author hero + 2x2 monospace metrics.
 */
export function AboutView() {
  return (
    <div className="flex flex-col gap-10">
      <section className="grid items-center gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <Badge variant="accent" className="w-fit">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            About Inky Pinky Tech
          </Badge>
          <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-text-primary lg:text-5xl">
            Engineering guides built to be clicked, tested, and shipped.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-text-muted sm:text-lg">
            Hi, I&rsquo;m Aswin Rajan — a full-stack architect focused on Clean Slice
            .NET 10 backends, Bulletproof React 19 interfaces, and pragmatic security
            boundaries that survive real production traffic.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/projects"
              className="inline-flex h-11 items-center gap-2 rounded-pill bg-action-primary px-6 text-sm font-bold text-action-primary-fg hover:bg-action-primary-hover"
            >
              <Code2 className="h-4 w-4" aria-hidden="true" />
              View case studies
            </Link>
            <Link
              to="/uses"
              className="inline-flex h-11 items-center gap-2 rounded-pill border border-border-subtle bg-surface-chrome px-6 text-sm font-semibold text-text-primary hover:bg-surface-muted"
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
              Explore /uses
            </Link>
            <Link
              to="/contact"
              className="inline-flex h-11 items-center gap-2 rounded-pill border border-border-strong px-6 text-sm font-semibold text-text-primary hover:bg-surface-chrome"
            >
              Get in touch
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* 2x2 Monospace Metrics */}
        <div
          aria-label="Engineering metrics"
          className="grid grid-cols-2 gap-4 lg:col-span-5"
        >
          {AUTHOR_METRICS.map((metric) => (
            <Card key={metric.label} className="bg-surface-code text-text-on-code">
              <CardHeader className="pb-1">
                <span className="font-mono text-3xl font-extrabold text-action-primary tabular-nums lg:text-4xl">
                  {metric.value}
                </span>
                <CardTitle className="text-sm text-text-on-code">
                  {metric.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-text-on-footer-muted">{metric.detail}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Clarity over Cleverness</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-text-muted">
              Every module boundary, database filter, and React component exists to
              reduce cognitive load for the next engineer opening the repo.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Interactive Learning</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-text-muted">
              Passive walls of code rarely stick. Inline quizzes, highlighted code
              steppers, and side-by-side comparisons turn reading into practice.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Security by Default</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-text-muted">
              Fail-closed authorization, cookie-only Duende BFF sessions, and safe
              Markdown AST rendering protect readers and authors alike.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
