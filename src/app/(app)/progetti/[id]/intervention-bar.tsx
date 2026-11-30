import { Badge } from "@/components/ui/badge";
import { FIRST_INTERVENTION, type Intervention } from "@/lib/interventions";
import { NATURE_LABELS, PHASES } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import { loadProjectSteps } from "./document-list";
import { InterventionDialog, InterventionMenu } from "./intervention-actions";
import { InterventionSwitch } from "./intervention-switch";

// Riga in cima al Percorso: l'intervento scelto (selettore se il progetto ne ha più di uno), natura,
// fase e date, e a destra le sue azioni. Admin, PM e TL aprono un intervento nuovo, modificano e
// chiudono; l'admin riporta alla fase precedente; admin e PM (canDelete) eliminano un intervento
// che non è I01. «Passa alla Fase N+1» sta nel Prossimo passo.
export async function InterventionBar({
  projectId,
  interventions,
  selected,
  canManage,
  canDelete,
  isAdmin,
}: {
  projectId: string;
  interventions: Intervention[];
  selected: Intervention;
  canManage: boolean;
  canDelete: boolean;
  isAdmin: boolean;
}) {
  const { open } = await loadProjectSteps(projectId, selected.code);
  const phase = selected.current_phase;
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
        {canManage && <InterventionDialog projectId={projectId} />}
        <InterventionMenu
          projectId={projectId}
          intervention={selected}
          canEdit={canManage}
          canBack={isAdmin && isOpen && phase > 0}
          canDelete={deletable}
          openSteps={open.map((s) => (s.feature ? `${s.code} ${s.feature}` : s.code))}
          documents={documents ?? 0}
        />
      </div>
    </div>
  );
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
