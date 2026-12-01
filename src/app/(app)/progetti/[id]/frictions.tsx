"use client";

import { type FormEvent, useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { MessageSquareWarning } from "lucide-react";
import { reportFrictionAction, reviewFrictionAction } from "../friction-actions";
import type { FormState } from "../actions";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { FrictionRow } from "@/lib/frictions";
import {
  FRICTION_KIND_LABELS,
  FRICTION_SOURCE_LABELS,
  FRICTION_STATUS_LABELS,
} from "@/lib/labels";

const initialState: FormState = { error: null };

// Invio senza il reset automatico del form di React: dopo un errore il testo scritto resta.
function useSubmit(formAction: (data: FormData) => void) {
  const [, startTransition] = useTransition();
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };
}
const kindItems = [{ value: "", label: "Da decidere" }, ...Object.entries(FRICTION_KIND_LABELS).map(([value, label]) => ({ value, label }))];
const statusItems = Object.entries(FRICTION_STATUS_LABELS).map(([value, label]) => ({ value, label }));

function KindSelect({ id, defaultValue }: { id: string; defaultValue: string }) {
  return (
    <Select name="kind" items={kindItems} defaultValue={defaultValue}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {kindItems.map((k) => (
          <SelectItem key={k.value} value={k.value}>
            {k.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// «Segnala frizione»: dalla scheda Frizioni (passo libero) o dalla pagina di un documento (passo e
// documento già compilati). La riga parte «Aperta»; il PM la rivede.
export function FrictionDialog({
  projectId,
  step = "",
  documentPath = "",
  intervention = "",
  size = "sm",
  control,
}: {
  projectId: string;
  step?: string;
  documentPath?: string;
  intervention?: string;
  size?: "sm" | "xs";
  // Aperto da fuori (voce del menu «⋯» del documento): senza il suo pulsante.
  control?: { open: boolean; onOpenChange: (open: boolean) => void };
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = control?.open ?? ownOpen;
  const setOpen = control?.onOpenChange ?? setOwnOpen;
  const [state, formAction, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await reportFrictionAction(projectId, prev, formData);
    if (result.ok) {
      setOpen(false);
      toast.success("Frizione segnalata: il PM la rivede nella scheda Frizioni.");
    }
    return result;
  }, initialState);
  const onSubmit = useSubmit(formAction);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!control && (
        <DialogTrigger render={<Button size={size} variant="ghost" />}>
          <MessageSquareWarning data-icon="inline-start" />
          Segnala frizione
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Segnala frizione</DialogTitle>
          <DialogDescription>
            Un punto in cui il metodo, un template o una skill non ha retto, o non è stato seguito. Scrivi il fatto,
            non un giudizio: serve a migliorare il framework.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <input type="hidden" name="document_path" value={documentPath} />
          <input type="hidden" name="intervention" value={intervention} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="friction-step">Passo</Label>
            <Input id="friction-step" name="step" defaultValue={step} placeholder="Fase 1 · T1.4 pilastro attori" required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="friction-what">Cosa è successo</Label>
            <Textarea id="friction-what" name="what" required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="friction-cost">Costo (facoltativo)</Label>
            <Input id="friction-cost" name="cost" placeholder="Mezza giornata di rifacimento" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="friction-kind">Tipo (facoltativo)</Label>
            <KindSelect id="friction-kind" defaultValue="" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="friction-proposal">Proposta (facoltativa)</Label>
            <Textarea id="friction-proposal" name="proposal" />
          </div>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <Button type="submit" disabled={pending} className="self-end">
            {pending ? "Invio…" : "Segnala"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Dettaglio di una frizione; chi può rivederla (PM, admin) cambia stato, tipo e nota.
function FrictionDetails({ row, canReview }: { row: FrictionRow; canReview: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await reviewFrictionAction(row.id, prev, formData);
    if (result.ok) {
      setOpen(false);
      toast.success("Revisione salvata.");
    }
    return result;
  }, initialState);
  const onSubmit = useSubmit(formAction);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="xs" variant="ghost" />}>{canReview ? "Rivedi" : "Dettagli"}</DialogTrigger>
      {/* Più larga del default: i testi sono lunghi. Se non basta lo schermo, scorre. */}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{row.step}</DialogTitle>
          <DialogDescription>
            {row.author || "—"} · {new Date(row.created_at).toLocaleDateString("it-IT")} · {FRICTION_SOURCE_LABELS[row.source]}
          </DialogDescription>
        </DialogHeader>
        <dl className="flex flex-col gap-3 text-sm">
          {row.document_path && (
            <div>
              <dt className="text-muted-foreground">Documento</dt>
              <dd className="font-mono text-xs">{row.document_path}</dd>
            </div>
          )}
          <div>
            <dt className="text-muted-foreground">Cosa è successo</dt>
            <dd className="whitespace-pre-wrap">{row.what}</dd>
          </div>
          {row.cost && (
            <div>
              <dt className="text-muted-foreground">Costo</dt>
              <dd className="whitespace-pre-wrap">{row.cost}</dd>
            </div>
          )}
          {row.proposal && (
            <div>
              <dt className="text-muted-foreground">Proposta</dt>
              <dd className="whitespace-pre-wrap">{row.proposal}</dd>
            </div>
          )}
          {!canReview && row.review_note && (
            <div>
              <dt className="text-muted-foreground">Nota di revisione</dt>
              <dd className="whitespace-pre-wrap">{row.review_note}</dd>
            </div>
          )}
        </dl>
        {canReview && (
          <form onSubmit={onSubmit} className="flex flex-col gap-4 border-t pt-4">
            <div className="grid grid-cols-2 gap-4">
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
                <Label htmlFor={`kind-${row.id}`}>Tipo</Label>
                <KindSelect id={`kind-${row.id}`} defaultValue={row.kind ?? ""} />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`note-${row.id}`}>Nota di revisione</Label>
              <Textarea
                id={`note-${row.id}`}
                name="review_note"
                defaultValue={row.review_note ?? ""}
                placeholder="Motivo dello scarto, o versione del framework che la recepisce"
              />
            </div>
            {state.error && <p className="text-sm text-destructive">{state.error}</p>}
            <Button type="submit" disabled={pending} className="self-end">
              {pending ? "Salvataggio…" : "Salva revisione"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Registro delle frizioni: scheda del progetto (showProject false) o vista di tutti i progetti
// in Amministrazione. canReview: PM del progetto o admin (la RLS lo verifica comunque).
export function FrictionTable({ rows, canReview, showProject }: { rows: FrictionRow[]; canReview: boolean; showProject?: boolean }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">Nessuna frizione.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Data</TableHead>
          {showProject && <TableHead>Progetto</TableHead>}
          <TableHead>Passo</TableHead>
          <TableHead>Cosa è successo</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead>Fonte</TableHead>
          <TableHead>Autore</TableHead>
          <TableHead>Stato</TableHead>
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="text-muted-foreground">{new Date(r.created_at).toLocaleDateString("it-IT")}</TableCell>
            {showProject && (
              <TableCell>
                {r.project ? (
                  <Link href={`/progetti/${r.project.id}/frizioni`} className="font-mono text-xs hover:underline">
                    {r.project.code}
                  </Link>
                ) : (
                  "—"
                )}
              </TableCell>
            )}
            <TableCell>
              {r.intervention && <span className="text-muted-foreground">{r.intervention} · </span>}
              {r.step}
            </TableCell>
            <TableCell title={r.what}>
              <span className="block max-w-xs truncate">{r.what}</span>
            </TableCell>
            <TableCell>{r.kind ? FRICTION_KIND_LABELS[r.kind] : "—"}</TableCell>
            <TableCell className="text-muted-foreground">{FRICTION_SOURCE_LABELS[r.source]}</TableCell>
            <TableCell>{r.author || "—"}</TableCell>
            <TableCell>
              <Badge variant={r.status === "aperta" ? "secondary" : "outline"}>{FRICTION_STATUS_LABELS[r.status]}</Badge>
            </TableCell>
            <TableCell className="text-right">
              <FrictionDetails row={r} canReview={canReview} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
