import { Badge } from "@/components/ui/badge";
import type { Intervention } from "@/lib/interventions";
import { NATURE_LABELS, PHASES } from "@/lib/labels";
import type { percorsoActions } from "@/lib/percorso";
import { createClient } from "@/lib/supabase/server";
import { InterventionDialog, InterventionMenu } from "./intervention-actions";
import { InterventionSwitch } from "./intervention-switch";

// Riga in cima al Percorso: l'intervento scelto (selettore se il progetto ne ha più di uno), natura,
// fase e date, e a destra le sue azioni (chi le vede lo dice percorsoActions). «Passa alla Fase N+1»
// sta nel Prossimo passo.
export async function InterventionBar({
  projectId,
  interventions,
  selected,
  actions,
  criticalPath,
  openSteps,
}: {
  projectId: string;
  interventions: Intervention[];
  selected: Intervention;
  actions: ReturnType<typeof percorsoActions>;
  // Percorso critico acceso: il dialog mostra «Documenti pronti entro».
  criticalPath: boolean;
  // Passi aperti dell'intervento, per l'avviso di Chiudi intervento.
  openSteps: string[];
}) {
  const phase = selected.current_phase;
  const isOpen = selected.status === "aperto";
  const dates = [selected.start_date, selected.end_date].filter(Boolean).map((d) => formatDate(d!));
  const { count: documents } = actions.delete
    ? await (await createClient())
        .from("documents")
        .select("path", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("intervention", selected.code)
    : { count: 0 };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {interventions.length > 1 ? (
          <InterventionSwitch projectId={projectId} interventions={interventions} selected={selected} />
        ) : (
          <span className="font-medium text-foreground">
            <span className="font-mono">{selected.code}</span> {selected.name}
          </span>
        )}
        {!isOpen && <Badge variant="secondary">Chiuso</Badge>}
        <span>{NATURE_LABELS[selected.nature]}</span>
        {isOpen && (
          <>
            <span aria-hidden>·</span>
            <span>
              Fase {phase} · {PHASES[phase]?.name}
            </span>
          </>
        )}
        {dates.length > 0 && (
          <>
            <span aria-hidden>·</span>
            <span>{dates.join(" – ")}</span>
          </>
        )}
      </div>
      <div className="flex items-center gap-1">
        {actions.edit && <InterventionDialog projectId={projectId} docsDue={criticalPath} />}
        <InterventionMenu
          projectId={projectId}
          intervention={selected}
          canEdit={actions.edit}
          canBack={actions.back}
          canDelete={actions.delete}
          openSteps={openSteps}
          documents={documents ?? 0}
          docsDue={criticalPath}
        />
      </div>
    </div>
  );
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
