"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { BacklogSendResult } from "@/lib/documents/icescrum";
import {
  connectIceScrumAction,
  disconnectIceScrumAction,
  previewBacklogExportAction,
  type PreviewResult,
  sendBacklogAction,
} from "../icescrum-actions";

// «Invia a iceScrum» sul CSV del backlog approvato: l'utente collega il suo token, sceglie la release,
// vede l'anteprima (cosa verrà creato e gli avvisi) e invia. Alla fine gli ID tornano nel CSV.

const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

export function IceScrumSend({ projectId, path }: { projectId: string; path: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // null: anteprima in caricamento.
  const [view, setView] = useState<PreviewResult | null>(null);
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BacklogSendResult | null>(null);
  const [pending, startTransition] = useTransition();

  function load(releaseId: number | null = null) {
    setView(null);
    setError(null);
    previewBacklogExportAction({ projectId, path, releaseId }).then(setView, () =>
      setView({ status: "error", error: "Anteprima non disponibile." }),
    );
  }

  function connect(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const connected = await connectIceScrumAction(token);
      if (connected.error) return setError(connected.error);
      setToken("");
      load();
    });
  }

  function disconnect() {
    startTransition(async () => {
      await disconnectIceScrumAction();
      setError(null);
      setView({ status: "disconnected" });
    });
  }

  function send(releaseId: number | null) {
    startTransition(async () => {
      const sent = await sendBacklogAction({ projectId, path, releaseId });
      if (sent.invalidToken) return setView({ status: "invalid_token" });
      if (sent.error || !sent.result) return setError(sent.error ?? "Invio non riuscito.");
      setError(null);
      setResult(sent.result);
    });
  }

  function close() {
    if (pending) return;
    setOpen(false);
    // Dopo un invio il CSV ha gli ID: la pagina si rilegge alla chiusura, così l'esito resta visibile.
    if (result) router.refresh();
  }

  const needsToken = view?.status === "disconnected" || view?.status === "invalid_token";
  const preview = view?.status === "ready" ? view.preview : null;
  // Storie da creare che non finiscono in uno sprint (senza stima, senza sprint o sprint che non c'è).
  const unplanned = preview ? preview.storiesToCreate - preview.storiesBySprint.reduce((sum, s) => sum + s.stories, 0) : 0;
  const nothing =preview !== null && preview.storiesToCreate === 0 && preview.idsToWriteBack === 0;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setResult(null);
          setOpen(true);
          load();
        }}
      >
        <Send /> Invia a iceScrum
      </Button>
      <Dialog open={open} onOpenChange={(value) => (value ? setOpen(true) : close())}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Invia il backlog a iceScrum</DialogTitle>
            <DialogDescription>
              Crea in iceScrum le Feature e le User Story del CSV, con stima e sprint, e riporta nel CSV gli ID di iceScrum.
              Le storie già inviate non si toccano: da qui in poi stato e sprint si gestiscono in iceScrum.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>{error}</AlertTitle>
            </Alert>
          )}

          {result ? (
            <Outcome result={result} />
          ) : (
            <>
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

              {needsToken && (
                <form id="icescrum-token-form" onSubmit={connect} className="flex flex-col gap-3">
                  {view.status === "invalid_token" && (
                    <Alert variant="destructive">
                      <AlertTitle>Il token iceScrum salvato non vale più: inseriscine uno nuovo.</AlertTitle>
                    </Alert>
                  )}
                  <p className="text-sm text-muted-foreground">
                    Collega il tuo utente iceScrum con un token personale: in iceScrum apri il tuo profilo e copia il token
                    dell&apos;API. L&apos;app lo salva cifrato e lo usa solo per le azioni che lanci tu: in iceScrum le storie
                    risultano create da te.
                  </p>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="icescrum-token">Token di iceScrum</Label>
                    <Input
                      id="icescrum-token"
                      type="password"
                      autoComplete="off"
                      value={token}
                      onChange={(event) => setToken(event.target.value)}
                    />
                  </div>
                </form>
              )}

              {preview && (
                <div className="flex min-w-0 flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-muted-foreground">Progetto iceScrum</span>
                    <code className="font-mono text-xs">{preview.projectKey}</code>
                    {preview.releases.length > 0 && (
                      <>
                        <span className="text-muted-foreground">· Release</span>
                        <Select
                          items={preview.releases.map((release) => ({ value: String(release.id), label: release.name }))}
                          value={String(preview.releaseId)}
                          onValueChange={(value) => load(Number(value))}
                          disabled={pending}
                        >
                          <SelectTrigger size="sm" aria-label="Release" className="max-w-64">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {preview.releases.map((release) => (
                              <SelectItem key={release.id} value={String(release.id)}>
                                {release.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </>
                    )}
                  </div>
                  {nothing ? (
                    <p className="text-sm">Tutte le storie del CSV sono già in iceScrum: niente da inviare.</p>
                  ) : (
                    <ul className="flex flex-col gap-1 text-sm">
                      {preview.storiesToCreate > 0 && (
                        <li>
                          Crea {count(preview.storiesToCreate, "storia", "storie")}:{" "}
                          {[
                            ...preview.storiesBySprint.map((s) => `${s.stories} nello sprint ${s.sprint}`),
                            unplanned > 0 && `${unplanned === 1 ? "1 resta" : `${unplanned} restano`} nel backlog`,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                          .
                        </li>
                      )}
                      {preview.featuresToCreate.length > 0 && (
                        <li>
                          Crea {count(preview.featuresToCreate.length, "Feature", "Feature")}:{" "}
                          <span className="text-muted-foreground">{preview.featuresToCreate.join(", ")}</span>
                        </li>
                      )}
                      {preview.skipped > 0 && <li>Salta {count(preview.skipped, "storia", "storie")} già in iceScrum.</li>}
                      {preview.idsToWriteBack > 0 && (
                        <li>Riporta nel CSV gli ID di {count(preview.idsToWriteBack, "storia", "storie")} già in iceScrum.</li>
                      )}
                    </ul>
                  )}
                  {preview.warnings.length > 0 && (
                    <Alert>
                      <AlertTitle>Da sapere prima di inviare</AlertTitle>
                      <AlertDescription>
                        <ul className="flex flex-col gap-1">
                          {preview.warnings.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}
                  {pending && (
                    <p className="text-sm text-muted-foreground">Invio in corso: può volerci un minuto. Non chiudere la pagina.</p>
                  )}
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    iceScrum: token collegato ·
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-xs text-muted-foreground"
                      title="L'app dimentica il tuo token; su iceScrum non cambia niente"
                      disabled={pending}
                      onClick={disconnect}
                    >
                      Scollega
                    </Button>
                  </p>
                </div>
              )}
            </>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={close} disabled={pending}>
              {result ? "Chiudi" : "Annulla"}
            </Button>
            {!result && needsToken && (
              <Button type="submit" form="icescrum-token-form" disabled={pending || !token.trim()}>
                {pending ? "Collegamento…" : "Collega iceScrum"}
              </Button>
            )}
            {!result && preview && (
              <Button onClick={() => send(preview.releaseId)} disabled={pending || nothing}>
                {pending ? "Invio…" : "Invia a iceScrum"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Esito dell'invio: cosa è stato creato (con i link), cosa non è riuscito e se gli ID sono nel CSV.
function Outcome({ result }: { result: BacklogSendResult }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 text-sm">
      {result.stopped && (
        <Alert variant="destructive">
          <AlertTitle>{result.stopped}</AlertTitle>
        </Alert>
      )}
      <p>
        {result.created.length === 0
          ? "Nessuna storia creata."
          : `In iceScrum: ${count(result.created.length, "storia creata", "storie create")}${
              result.featuresCreated ? `, ${count(result.featuresCreated, "Feature creata", "Feature create")}` : ""
            }.`}
        {result.skipped > 0 && ` ${count(result.skipped, "storia saltata", "storie saltate")} perché già in iceScrum.`}
      </p>
      {result.created.length > 0 && (
        <ul className="flex max-h-40 flex-wrap gap-x-3 gap-y-1 overflow-y-auto">
          {result.created.map((story) => (
            <li key={story.usId}>
              <a href={story.permalink} target="_blank" rel="noreferrer" className="font-mono text-xs text-primary hover:underline">
                {story.usId}
              </a>
            </li>
          ))}
        </ul>
      )}
      {result.writeBack === "saved" && (
        <p className="text-muted-foreground">
          Gli ID di iceScrum sono nel CSV.
          {result.indexStale && " L'indice dell'app non si è aggiornato: lo ripara il webhook di GitLab o «Reindicizza da GitLab»."}
        </p>
      )}
      {result.writeBack === "conflict" && (
        <Alert>
          <AlertTitle>ID non riportati nel CSV</AlertTitle>
          <AlertDescription>
            Il CSV è cambiato durante l&apos;invio. Chiudi e rilancia «Invia a iceScrum»: le storie già create si riconoscono
            e si riportano solo gli ID.
          </AlertDescription>
        </Alert>
      )}
      {result.problems.length > 0 && (
        <Alert>
          <AlertTitle>Da sistemare in iceScrum</AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-1">
              {result.problems.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
