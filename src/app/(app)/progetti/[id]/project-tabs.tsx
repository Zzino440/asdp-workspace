"use client";

import Link from "next/link";
import { useSearchParams, useSelectedLayoutSegment } from "next/navigation";
import { cn } from "cn";

const TABS = [
  { segment: null, label: "Percorso", path: "" },
  { segment: "percorso-critico", label: "Percorso critico", path: "/percorso-critico" },
  { segment: "file", label: "File", path: "/file" },
  { segment: "frizioni", label: "Frizioni", path: "/frizioni" },
  { segment: "impostazioni", label: "Impostazioni", path: "/impostazioni" },
] as const;

// Schede del progetto; la scheda attiva è il segmento sotto il layout (null = Percorso).
// L'intervento scelto (?intervento=I02) passa da una scheda all'altra, così tornando al Percorso
// non si finisce sull'intervento di default.
export function ProjectTabs({
  projectId,
  files,
  settings,
  criticalPath,
}: {
  projectId: string;
  files: boolean;
  settings: boolean;
  criticalPath: boolean;
}) {
  const segment = useSelectedLayoutSegment();
  const intervention = useSearchParams().get("intervento");
  const query = intervention && /^I\d{2,}$/.test(intervention) ? `?intervento=${intervention}` : "";
  const show = { file: files, impostazioni: settings, "percorso-critico": criticalPath } as Record<string, boolean>;
  const tabs = TABS.filter((t) => t.segment === null || show[t.segment]);

  return (
    <nav aria-label="Sezioni del progetto" className="flex gap-6 border-b">
      {tabs.map((t) => {
        const active = segment === t.segment;
        return (
          <Link
            key={t.label}
            href={`/progetti/${projectId}${t.path}${query}`}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 pb-2 text-sm transition-colors",
              active
                ? "border-primary font-medium text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
