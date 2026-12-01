"use client";

import Link from "next/link";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PHASES } from "@/lib/labels";
import { useInterventionTransition } from "./intervention-transition";

type Item = { id: string; code: string; name: string; status: string; current_phase: number };

// Selettore dell'intervento nella riga in cima al Percorso (progetti con più interventi): il
// pulsante mostra quello che si sta guardando, ogni voce porta al Percorso di quell'intervento.
export function InterventionSwitch({
  projectId,
  interventions,
  selected,
}: {
  projectId: string;
  interventions: Item[];
  selected: Item;
}) {
  const { pending, go } = useInterventionTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button size="sm" variant="outline" title="Cambia intervento" disabled={pending} aria-busy={pending || undefined} />}
      >
        <span className="font-mono">{selected.code}</span>
        {selected.name}
        {pending ? <Loader2 data-icon="inline-end" className="animate-spin" /> : <ChevronDown data-icon="inline-end" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto min-w-64">
        {interventions.map((i) => (
          <DropdownMenuItem
            key={i.id}
            render={<Link href={`/progetti/${projectId}?intervento=${i.code}`} />}
            onClick={(event) => {
              // Clic normale: transizione (selettore che gira, pagina attenuata); con Ctrl o in una nuova scheda resta un link.
              if (event.ctrlKey || event.metaKey || event.shiftKey || i.code === selected.code) return;
              event.preventDefault();
              go(`/progetti/${projectId}?intervento=${i.code}`);
            }}
            aria-current={i.code === selected.code ? "page" : undefined}
          >
            <span className="font-mono">{i.code}</span>
            <span className="flex-1 truncate">{i.name}</span>
            <span className="text-xs text-muted-foreground">
              {i.status === "chiuso" ? "chiuso" : `Fase ${i.current_phase} · ${PHASES[i.current_phase]?.name}`}
            </span>
            {i.code === selected.code ? <Check /> : <span className="size-4" aria-hidden />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
