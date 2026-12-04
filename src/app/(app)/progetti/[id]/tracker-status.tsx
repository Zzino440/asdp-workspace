import { loadTracker } from "@/lib/documents/tracker";
import { createClient } from "@/lib/supabase/server";
import { romeDay } from "@/lib/time";
import { sprintDaysLeft, TRACKER_LABELS } from "@/lib/tracker";
import { IceScrumConnect } from "./icescrum-connect";

// Riga dell'intestazione del progetto con lo sprint in corso nello strumento di PM (sola lettura:
// board, stato e pianificazione restano lì). Niente riga se il progetto non ha uno strumento.
export async function TrackerStatus({ projectId }: { projectId: string }) {
  const tracker = await loadTracker(await createClient(), projectId);
  if (tracker.status === "none") return null;
  const tool = TRACKER_LABELS[tracker.status === "ok" ? tracker.data.kind : tracker.kind];
  if (tracker.status === "not_connected") {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        Sprint e stato delle storie si leggono da {tool} con il tuo token. <IceScrumConnect />
      </p>
    );
  }
  if (tracker.status !== "ok") {
    return <p className="text-sm text-muted-foreground">{tool} non risponde o non ti dà accesso al progetto: sprint e storie non sono disponibili.</p>;
  }
  const { sprint, url } = tracker.data;
  const left = sprint ? sprintDaysLeft(sprint, romeDay()) : 0;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      {sprint ? (
        <>
          <span className="font-medium text-foreground">{sprint.name}</span>
          <span>
            · {sprint.done} di {sprint.total} storie fatte ·{" "}
            {left === 0 ? "ultimo giorno passato" : left === 1 ? "ultimo giorno" : `${left} giorni lavorativi rimasti`}
          </span>
        </>
      ) : (
        <span>Nessuno sprint in corso</span>
      )}
      <a href={url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
        Apri {tool}
      </a>
    </p>
  );
}
