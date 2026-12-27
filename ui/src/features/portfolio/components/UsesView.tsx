import { Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { USES_CATEGORIES } from "../data/portfolio-content";

/**
 * Page 4 — `/uses` Stack Strip.
 */
export function UsesView() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <Badge variant="accent" className="w-fit">
          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
          /uses
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary lg:text-4xl">
          The Stack Behind Inky Pinky Tech
        </h1>
        <p className="max-w-2xl text-base text-text-muted">
          Every framework, database, and verification gate powering this site — kept
          minimal, boring, and strictly typed.
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-3">
        {USES_CATEGORIES.map((category) => (
          <Card key={category.id} className="h-full">
            <CardHeader>
              <CardTitle>{category.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col divide-y divide-border-subtle">
                {category.items.map((item) => (
                  <li key={item.name} className="py-3 first:pt-0 last:pb-0">
                    <p className="font-mono text-sm font-bold text-text-primary">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-text-muted">{item.role}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
