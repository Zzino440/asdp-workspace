"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Video } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { IMPORT_MAX } from "@/lib/meeting-file";
import {
  connectFathomAction,
  disconnectFathomAction,
  importMeetingsAction,
  listMeetingsAction,
  type MeetingsResult,
} from "../fathom-actions";

// «Importa da Fathom» nei file di supporto: l'utente collega la sua chiave API, sceglie tra le sue
// riunioni recenti e le trascrizioni diventano file in supporto/riunioni/ (un solo salvataggio).

const dateFormat = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", dateStyle: "medium", timeStyle: "short" });

const documentHref = (projectId: string, path: string) =>
  `/progetti/${projectId}/documenti/${path.split("/").map(encodeURIComponent).join("/")}`;

export function FathomImport({
  projectId,
  // Cartella riunioni/ nella scheda File: ci si arriva dopo l'importazione.
  folderHref,
}: {
  projectId: string;
  folderHref: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // null: elenco in caricamento.
  const [view, setView] = useState<MeetingsResult | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  function load() {
    setView(null);
    setSelected([]);
    setError(null);
    listMeetingsAction(projectId).then(setView, () => setView({ status: "error", error: "Elenco delle riunioni non disponibile." }));
  }

  function connect(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await connectFathomAction(apiKey);
      if (result.error) return setError(result.error);
      setApiKey("");
      load();
    });
  }

  function disconnect() {
    startTransition(async () => {
      await disconnectFathomAction();
      setError(null);
      setSkipped([]);
      setView({ status: "disconnected" });
    });
  }

  function importSelected() {
    startTransition(async () => {
      const result = await importMeetingsAction({ projectId, recordingIds: selected });
      if (result.invalidKey) return setView({ status: "invalid_key" });
      if (result.error) return setError(result.error);
      const count = result.imported ?? 0;
      if (count) toast.success(count === 1 ? "Riunione importata nei file di supporto." : `${count} riunioni importate nei file di supporto.`);
      router.refresh();
      if (result.skipped?.length) {
        // Qualcosa è rimasto fuori: il dialogo resta aperto con il motivo e l'elenco aggiornato.
        setSkipped(result.skipped);
        return load();
      }
      setOpen(false);
      router.push(folderHref, { scroll: false });
    });
  }

  const toggle = (id: number, checked: boolean) =>
    setSelected((current) => (checked ? [...current, id] : current.filter((s) => s !== id)));
  const full = selected.length >= IMPORT_MAX;
  const needsKey = view?.status === "disconnected" || view?.status === "invalid_key";

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setSkipped([]);
          setOpen(true);
          load();
        }}
      >
        <Video /> Importa da Fathom
      </Button>
      <Dialog open={open} onOpenChange={(value) => !pending && setOpen(value)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Importa riunioni da Fathom</DialogTitle>
            <DialogDescription>
              La trascrizione di ogni riunione scelta diventa un file di supporto nella cartella riunioni: Claude la legge da
              lì per il Verbale di Kickoff e i Requisiti Consolidati.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>{error}</AlertTitle>
            </Alert>
          )}
          {skipped.length > 0 && (
            <Alert>
              <AlertTitle>Non importate</AlertTitle>
              <AlertDescription>
                <ul className="flex flex-col gap-1">
                  {skipped.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {view === null && (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          )}

          {view?.status === "error" && (
            <Alert variant="destructive">
              <AlertTitle>{view.error}</AlertTitle>
            </Alert>
          )}

          {needsKey && (
            <form id="fathom-key-form" onSubmit={connect} className="flex flex-col gap-3">
              {view.status === "invalid_key" && (
                <Alert variant="destructive">
                  <AlertTitle>La chiave Fathom salvata non vale più: inseriscine una nuova.</AlertTitle>
                </Alert>
              )}
              <p className="text-sm text-muted-foreground">
                Collega il tuo account Fathom con una chiave API personale: in Fathom apri Settings, poi API Access, e
                genera una chiave. L&apos;app la salva cifrata e la usa solo per leggere le riunioni che puoi già vedere su
                Fathom.
              </p>
              <div className="flex flex-col gap-2">
                <Label htmlFor="fathom-key">Chiave API di Fathom</Label>
                <Input
                  id="fathom-key"
                  type="password"
                  autoComplete="off"
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                />
              </div>
            </form>
          )}

          {view?.status === "ready" && (
            // min-w-0: la colonna della griglia del dialogo non si allarga fino ai titoli lunghi, che si troncano.
            <div className="flex min-w-0 flex-col gap-3">
              {view.meetings.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nessuna riunione registrata negli ultimi 30 giorni.</p>
              ) : (
                <ul className="flex max-h-96 flex-col overflow-y-auto">
                  {view.meetings.map((meeting) => {
                    const checked = selected.includes(meeting.recordingId);
                    const details = [
                      dateFormat.format(new Date(meeting.startedAt)),
                      meeting.durationMinutes && `${meeting.durationMinutes} min`,
                      meeting.participants.join(", "),
                    ].filter(Boolean);
                    return (
                      <li key={meeting.recordingId} className="border-b last:border-b-0">
                        <label className="flex items-start gap-3 rounded-md px-2 py-2 hover:bg-muted/50">
                          <Checkbox
                            className="mt-0.5"
                            checked={checked}
                            disabled={pending || Boolean(meeting.importedPath) || (full && !checked)}
                            onCheckedChange={(value) => toggle(meeting.recordingId, value)}
                          />
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-sm font-medium">{meeting.title}</span>
                              {meeting.importedPath && (
                                <Badge
                                  variant="secondary"
                                  render={<Link href={documentHref(projectId, meeting.importedPath)} onClick={() => setOpen(false)} />}
                                >
                                  Già importata
                                </Badge>
                              )}
                            </span>
                            <span className="text-xs text-muted-foreground">{details.join(" · ")}</span>
                            {meeting.externalDomains.length > 0 && (
                              <span className="text-xs text-muted-foreground">Esterni: {meeting.externalDomains.join(", ")}</span>
                            )}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
              {view.truncated && (
                <p className="text-xs text-muted-foreground">
                  Fathom ha altre riunioni negli ultimi 30 giorni: qui ne vedi 50.
                </p>
              )}
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                Fathom: chiave collegata ·
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs text-muted-foreground"
                  title="L'app dimentica la tua chiave; su Fathom non cambia niente"
                  disabled={pending}
                  onClick={disconnect}
                >
                  Scollega
                </Button>
              </p>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              {skipped.length ? "Chiudi" : "Annulla"}
            </Button>
            {needsKey && (
              <Button type="submit" form="fathom-key-form" disabled={pending || !apiKey.trim()}>
                {pending ? "Collegamento…" : "Collega Fathom"}
              </Button>
            )}
            {view?.status === "ready" && (
              <Button onClick={importSelected} disabled={pending || selected.length === 0}>
                {pending
                  ? "Importazione…"
                  : selected.length > 1
                    ? `Importa ${selected.length} riunioni`
                    : "Importa la riunione"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
