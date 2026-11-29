import Link from "next/link";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { type Intervention } from "@/lib/interventions";
import { NATURE_LABELS, PHASES } from "@/lib/labels";
import { phaseComplete } from "@/lib/phase-progress";
import { PhaseChangeButton } from "./advance-phase";
import { loadProjectSteps } from "./document-list";
import { InterventionDialog, InterventionStatusButton } from "./intervention-actions";

// Interventi del progetto in cima al Percorso: si sceglie quale vedere (?intervento=I02), con
// natura, fase e date; admin, PM e TL aprono, modificano, chiudono e cambiano fase.
export async function InterventionBar({
  projectId,
  interventions,
  selected,
  canManage,
  isAdmin,
}: {
  projectId: string;
  interventions: Intervention[];
  selected: Intervention;
  canManage: boolean;
  isAdmin: boolean;
}) {
  const { mapTypes, features, open } = await loadProjectSteps(projectId, selected.code);
  const phase = selected.current_phase;
  // "Passa alla Fase N+1" quando la fase corrente è completa (stessa regola di mappa e lista).
  const ready = phaseComplete(mapTypes, features, phase);
  const isOpen = selected.status === "aperto";
  const dates = [selected.start_date, selected.end_date].filter(Boolean).map((d) => formatDate(d!));

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-1 text-xs text-muted-foreground">Interventi</h2>
        {interventions.map((i) => (
          <Link
            key={i.id}
            href={`/progetti/${projectId}?intervento=${i.code}`}
            aria-current={i.id === selected.id ? "page" : undefined}
            className={cn(buttonVariants({ size: "xs", variant: i.id === selected.id ? "secondary" : "ghost" }))}
          >
            <span className="font-mono">{i.code}</span> {i.name}
            {i.status === "chiuso" && <span className="text-muted-foreground">· chiuso</span>}
          </Link>
        ))}
        {canManage && <InterventionDialog projectId={projectId} />}
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">
          {selected.code} · {selected.name}
        </span>
        {!isOpen && <Badge variant="secondary">Chiuso</Badge>}
        <span aria-hidden>·</span>
        <span>{NATURE_LABELS[selected.nature]}</span>
        <span aria-hidden>·</span>
        <span>
          Fase {phase} · {PHASES[phase]?.name}
        </span>
        {dates.length > 0 && (
          <>
            <span aria-hidden>·</span>
            <span>{dates.join(" – ")}</span>
          </>
        )}
        {canManage && isOpen && phase < 4 && ready && (
          <PhaseChangeButton interventionId={selected.id} from={phase} to={phase + 1} />
        )}
        {isAdmin && isOpen && phase > 0 && <PhaseChangeButton interventionId={selected.id} from={phase} to={phase - 1} />}
        {canManage && (
          <>
            {/* Chiuso: nome, natura e date fermi (trigger interventions_closed), si riapre prima. */}
            {isOpen && <InterventionDialog projectId={projectId} intervention={selected} />}
            <InterventionStatusButton
              intervention={selected}
              openSteps={open.map((s) => (s.feature ? `${s.code} ${s.feature}` : s.code))}
            />
          </>
        )}
      </div>
    </section>
  );
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
