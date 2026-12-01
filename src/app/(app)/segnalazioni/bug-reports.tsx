"use client";

import { type FormEvent, useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { markBugReportsSeenAction, reviewBugReportAction } from "./actions";
import type { FormState } from "../progetti/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { BugReportRow } from "@/lib/bug-reports";
import { BUG_SOURCE_LABELS, BUG_STATUS_LABELS } from "@/lib/labels";

const initialState: FormState = { error: null };
const statusItems = Object.entries(BUG_STATUS_LABELS).map(([value, label]) => ({ value, label }));

// Aprire «Segnalazioni» segna come viste le risposte ricevute.
export function MarkBugReportsSeen() {
  useEffect(() => {
    void markBugReportsSeenAction();
  }, []);
  return null;
}

// Dettaglio di una segnalazione; l'admin (canReview) cambia stato e scrive la nota di risposta.
function BugReportDetails({ row, canReview }: { row: BugReportRow; canReview: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await reviewBugReportAction(row.id, prev, formData);
    if (result.ok) {
      setOpen(false);
      toast.success("Risposta salvata.");
    }
    return result;
  }, initialState);
  const [, startTransition] = useTransition();
  // Invio senza il reset automatico del form di React: dopo un errore il testo scritto resta.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="xs" variant="ghost" />}>{canReview ? "Rivedi" : "Dettagli"}</DialogTrigger>
      {/* Più larga del default: i testi sono lunghi. Se non basta lo schermo, scorre. */}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Segnalazione</DialogTitle>
          <DialogDescription>
            {canReview && `${row.author || "—"} · `}
            {new Date(row.created_at).toLocaleDateString("it-IT")} · {BUG_SOURCE_LABELS[row.source]}
          </DialogDescription>
        </DialogHeader>
        <dl className="flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Cosa è successo</dt>
            <dd className="whitespace-pre-wrap">{row.what}</dd>
          </div>
          {row.page && (
            <div>
              <dt className="text-muted-foreground">Pagina</dt>
              <dd className="font-mono text-xs break-all">{row.page}</dd>
            </div>
          )}
          {row.digest && (
            <div>
              <dt className="text-muted-foreground">Codice dell&apos;errore</dt>
              <dd className="font-mono text-xs">{row.digest}</dd>
            </div>
          )}
          {canReview && (
            <div>
              <dt className="text-muted-foreground">Versione e browser</dt>
              <dd className="font-mono text-xs break-all">
                {row.app_version ?? "—"} · {row.user_agent ?? "—"}
              </dd>
            </div>
          )}
          {!canReview && (
            <div>
              <dt className="text-muted-foreground">Risposta</dt>
              <dd className="whitespace-pre-wrap">{row.admin_note || "Ancora nessuna risposta."}</dd>
            </div>
          )}
        </dl>
        {canReview && (
          <form onSubmit={onSubmit} className="flex flex-col gap-4 border-t pt-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor={`status-${row.id}`}>Stato</Label>
              <Select name="status" items={statusItems} defaultValue={row.status}>
                <SelectTrigger id={`status-${row.id}`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusItems.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`note-${row.id}`}>Risposta per chi ha segnalato</Label>
              <Textarea
                id={`note-${row.id}`}
                name="admin_note"
                defaultValue={row.admin_note ?? ""}
                placeholder="Cosa è stato fatto, in quale versione, o perché non si interviene"
              />
            </div>
            {state.error && <p className="text-sm text-destructive">{state.error}</p>}
            <Button type="submit" disabled={pending} className="self-end">
              {pending ? "Salvataggio…" : "Salva risposta"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Elenco delle segnalazioni: le proprie nella pagina «Segnalazioni», tutte in Amministrazione
// (canReview: admin, la RLS lo verifica comunque).
export function BugReportTable({ rows, canReview }: { rows: BugReportRow[]; canReview?: boolean }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">Nessuna segnalazione.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Data</TableHead>
          {canReview && <TableHead>Autore</TableHead>}
          {canReview && <TableHead>Progetto</TableHead>}
          <TableHead>Pagina</TableHead>
          <TableHead>Cosa è successo</TableHead>
          <TableHead>Stato</TableHead>
          {!canReview && <TableHead>Risposta</TableHead>}
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="text-muted-foreground">{new Date(r.created_at).toLocaleDateString("it-IT")}</TableCell>
            {canReview && <TableCell>{r.author || "—"}</TableCell>}
            {canReview && (
              <TableCell>
                {r.project ? (
                  <Link href={`/progetti/${r.project.id}`} className="font-mono text-xs hover:underline">
                    {r.project.code}
                  </Link>
                ) : (
                  "—"
                )}
              </TableCell>
            )}
            <TableCell title={r.page ?? undefined}>
              {r.page ? (
                <span className="block max-w-48 truncate font-mono text-xs text-muted-foreground">{r.page}</span>
              ) : (
                "—"
              )}
            </TableCell>
            <TableCell title={r.what}>
              <span className="block max-w-xs truncate">{r.what}</span>
            </TableCell>
            <TableCell>
              <Badge variant={r.status === "nuova" ? "secondary" : "outline"}>{BUG_STATUS_LABELS[r.status]}</Badge>
            </TableCell>
            {!canReview && (
              <TableCell title={r.admin_note ?? undefined}>
                {r.admin_note ? <span className="block max-w-xs truncate">{r.admin_note}</span> : "—"}
              </TableCell>
            )}
            <TableCell className="text-right">
              <BugReportDetails row={r} canReview={!!canReview} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
