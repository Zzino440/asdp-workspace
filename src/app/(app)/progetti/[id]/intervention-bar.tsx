import { Badge } from "@/components/ui/badge";
import { FIRST_INTERVENTION, type Intervention } from "@/lib/interventions";
import { NATURE_LABELS, PHASES } from "@/lib/labels";
import { phaseComplete } from "@/lib/phase-progress";
import { createClient } from "@/lib/supabase/server";
import { PhaseChangeButton } from "./advance-phase";
import { loadProjectSteps } from "./document-list";
import { InterventionDeleteButton, InterventionDialog, InterventionStatusButton } from "./intervention-actions";

// Intervento scelto in cima al Percorso (si cambia dal selettore nell'intestazione), con
// natura, fase e date; admin, PM e TL aprono, modificano, chiudono e cambiano fase; admin e PM
// (canDelete) eliminano un intervento che non è I01.
export async function InterventionBar({
  projectId,
  selected,
  canManage,
  canDelete,
  isAdmin,
}: {
  projectId: string;
  selected: Intervention;
  canManage: boolean;
  canDelete: boolean;
  isAdmin: boolean;
}) {
  const { mapTypes, features, open } = await loadProjectSteps(projectId, selected.code);
  const phase = selected.current_phase;
  // "Passa alla Fase N+1" quando la fase corrente è completa (stessa regola di mappa e lista).
  const ready = phaseComplete(mapTypes, features, phase);
  const isOpen = selected.status === "aperto";
  const dates = [selected.start_date, selected.end_date].filter(Boolean).map((d) => formatDate(d!));
  const deletable = canDelete && selected.code !== FIRST_INTERVENTION;
  const { count: documents } = deletable
    ? await (await createClient())
        .from("documents")
        .select("path", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("intervention", selected.code)
    : { count: 0 };

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border p-4">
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
            <InterventionDialog projectId={projectId} />
          </>
        )}
        {deletable && <InterventionDeleteButton projectId={projectId} intervention={selected} documents={documents ?? 0} />}
      </div>
    </section>
  );
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
