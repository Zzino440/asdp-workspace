"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { PHASES } from "@/lib/labels";

type Item = { id: string; code: string; name: string; status: string; current_phase: number };

// Interventi nell'intestazione fissa: quello che si sta guardando resta evidenziato anche scorrendo
// la mappa. L'attivo è quello dell'URL (?intervento=), altrimenti il fallback del server (ultimo
// guardato o default, stessa regola del Percorso). Ogni chip porta al Percorso di quell'intervento.
export function InterventionSwitch({
  projectId,
  interventions,
  fallback,
}: {
  projectId: string;
  interventions: Item[];
  fallback: string | null;
}) {
  const fromUrl = useSearchParams().get("intervento");
  const selected = interventions.some((i) => i.code === fromUrl) ? fromUrl : fallback;

  return (
    <nav aria-label="Interventi del progetto" className="flex flex-wrap items-center gap-1">
      {interventions.map((i) => {
        const active = i.code === selected;
        return (
          <Link
            key={i.id}
            href={`/progetti/${projectId}?intervento=${i.code}`}
            aria-current={active ? "page" : undefined}
            className={cn(
              buttonVariants({ size: "xs", variant: active ? "secondary" : "ghost" }),
              !active && "text-muted-foreground",
            )}
          >
            <span className="font-mono">{i.code}</span> {i.name}
            {i.status === "chiuso" ? " · chiuso" : ` · Fase ${i.current_phase} · ${PHASES[i.current_phase]?.name}`}
          </Link>
        );
      })}
    </nav>
  );
}
