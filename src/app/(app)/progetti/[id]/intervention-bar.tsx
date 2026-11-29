import { Badge } from "@/components/ui/badge";
import { FIRST_INTERVENTION, type Intervention } from "@/lib/interventions";
import { NATURE_LABELS } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import { loadProjectSteps } from "./document-list";
import { InterventionMenu } from "./intervention-actions";

// Riga sottile in cima al Percorso con natura e date dell'intervento scelto (codice, nome e fase
// stanno nell'intestazione) e il menu delle sue azioni: admin, PM e TL modificano e chiudono,
// l'admin riporta alla fase precedente, admin e PM (canDelete) eliminano un intervento che non è
// I01. «Passa alla Fase N+1» sta nel Prossimo passo, il nuovo intervento nell'intestazione.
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
        {!isOpen && <Badge variant="secondary">Chiuso</Badge>}
        <span>{NATURE_LABELS[selected.nature]}</span>
        {dates.length > 0 && (
          <>
            <span aria-hidden>·</span>
            <span>{dates.join(" – ")}</span>
          </>
        )}
      </div>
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
  );
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
