"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { createIntervention, deleteIntervention, type FormState, setInterventionStatus, updateIntervention } from "../actions";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PhaseChangeButton } from "./advance-phase";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NATURE_LABELS } from "@/lib/labels";

type Editable = {
  id: string;
  code: string;
  name: string;
  nature: string;
  start_date: string | null;
  end_date: string | null;
  docs_due_date?: string | null;
};
type State = FormState & { code?: string };

const natureItems = Object.entries(NATURE_LABELS).map(([value, label]) => ({ value, label }));
const initialState: State = { error: null };

// Nuovo intervento (senza intervention) o modifica di nome, natura e date (admin, PM o TL; RLS).
// Dopo la creazione il Percorso passa al nuovo intervento. Con open/onOpenChange si apre da fuori
// (menu dell'intervento) e non disegna il proprio pulsante.
export function InterventionDialog({
  projectId,
  intervention,
  open: controlled,
  onOpenChange,
  docsDue = true,
}: {
  projectId: string;
  intervention?: Editable;
  // false con il Percorso critico spento: il traguardo resta salvato ma non si mostra.
  docsDue?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const setOpen = onOpenChange ?? setOwn;
  const [state, formAction, pending] = useActionState(async (prev: State, formData: FormData): Promise<State> => {
    const result = intervention
      ? await updateIntervention(intervention.id, prev, formData)
      : await createIntervention(projectId, prev, formData);
    if (result.ok) {
      setOpen(false);
      toast.success("code" in result && result.code ? `Intervento ${result.code} aperto.` : "Intervento aggiornato.");
      if ("code" in result && result.code) router.push(`/progetti/${projectId}?intervento=${result.code}`);
    }
    return result;
  }, initialState);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlled === undefined && (
        <DialogTrigger render={<Button size="xs" variant="ghost" />}>
          {intervention ? <Pencil data-icon="inline-start" /> : <Plus data-icon="inline-start" />}
          {intervention ? "Modifica" : "Nuovo intervento"}
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{intervention ? `Modifica ${intervention.code}` : "Nuovo intervento"}</DialogTitle>
          {!intervention && (
            <DialogDescription>
              Un ciclo ASDP nuovo nello stesso progetto, ad esempio un&apos;evolutiva: ha fase e documenti suoi, mentre
              team, repo, file e documenti di prodotto (Architettura, Contesto tecnico) restano quelli del progetto.
            </DialogDescription>
          )}
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="intervention-name">Nome</Label>
            <Input
              id="intervention-name"
              name="name"
              defaultValue={intervention?.name ?? ""}
              placeholder="Evolutiva Pagamenti"
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Natura</Label>
            <Select name="nature" items={natureItems} defaultValue={intervention?.nature ?? "evolutiva"}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {natureItems.map((n) => (
                  <SelectItem key={n.value} value={n.value}>
                    {n.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="intervention-start">Inizio previsto</Label>
              <Input id="intervention-start" name="start_date" type="date" defaultValue={intervention?.start_date ?? ""} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="intervention-end">Fine prevista</Label>
              <Input id="intervention-end" name="end_date" type="date" defaultValue={intervention?.end_date ?? ""} />
            </div>
          </div>
          {docsDue ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="intervention-docs-due">Documenti pronti entro</Label>
              <Input id="intervention-docs-due" name="docs_due_date" type="date" defaultValue={intervention?.docs_due_date ?? ""} />
              <p className="text-xs text-muted-foreground">
                Traguardo intermedio nel Percorso critico. Lo scostamento si misura sulla fine prevista.
              </p>
            </div>
          ) : (
            <input type="hidden" name="docs_due_date" value={intervention?.docs_due_date ?? ""} />
          )}
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <Button type="submit" disabled={pending} className="self-end">
            {pending ? "Salvataggio…" : intervention ? "Salva" : "Apri intervento"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Chiude o riapre un intervento con conferma (dal menu dell'intervento). I passi aperti non
// bloccano la chiusura: si avvisa.
export function InterventionStatusDialog({
  intervention,
  openSteps,
  open,
  onOpenChange: setOpen,
}: {
  intervention: { id: string; code: string; status: string };
  openSteps: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const closing = intervention.status === "aperto";

  // A ogni apertura si riparte senza errore.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setError(null);
  }

  function confirm() {
    startTransition(async () => {
      const response = await setInterventionStatus(intervention.id, closing ? "chiuso" : "aperto");
      if (response.error) setError(response.error);
      else {
        setOpen(false);
        toast.success(`Intervento ${intervention.code} ${closing ? "chiuso" : "riaperto"}.`);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={(value) => !pending && setOpen(value)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{closing ? `Chiudere ${intervention.code}?` : `Riaprire ${intervention.code}?`}</DialogTitle>
          <DialogDescription>
            {closing
              ? "L'intervento esce dalla Dashboard e da Approvazioni; i suoi documenti restano consultabili dal Percorso. Si può riaprire. Il progetto resta aperto, con gli altri interventi: per chiudere tutto il progetto si usa lo stato in Impostazioni."
              : "L'intervento torna nella Dashboard e nel Percorso come aperto."}
          </DialogDescription>
        </DialogHeader>
        {closing && openSteps.length > 0 && (
          <Alert>
            <AlertTitle>
              Passi ancora aperti: {openSteps.join(", ")}. La chiusura non li blocca.
            </AlertTitle>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertTitle>{error}</AlertTitle>
          </Alert>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Annulla
          </Button>
          <Button onClick={confirm} disabled={pending}>
            {pending ? "Salvataggio…" : closing ? "Chiudi intervento" : "Riapri intervento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Elimina un intervento (non I01) con i suoi documenti, scrivendo il codice per confermare (admin
// o PM; dal menu dell'intervento). Dopo, il Percorso torna all'intervento di default.
export function InterventionDeleteDialog({
  projectId,
  intervention,
  documents,
  open,
  onOpenChange: setOpen,
}: {
  projectId: string;
  intervention: { id: string; code: string; name: string };
  documents: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // A ogni apertura si riparte con il campo vuoto e senza errore.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTyped("");
      setError(null);
    }
  }

  function confirm() {
    startTransition(async () => {
      const response = await deleteIntervention(projectId, intervention.id);
      if (response.error) setError(response.error);
      else {
        setOpen(false);
        toast.success(`Intervento ${intervention.code} eliminato.`);
        router.push(`/progetti/${projectId}`);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={(value) => !pending && setOpen(value)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Eliminare {intervention.code} · {intervention.name}?
          </DialogTitle>
          <DialogDescription>
            Spariscono dall&apos;app l&apos;intervento e{" "}
            {documents === 0 ? "nessun documento" : documents === 1 ? "il suo documento" : `i suoi ${documents} documenti`},
            con attività e notifiche; su GitLab un commit cancella la cartella interventi/{intervention.code}/ (resta
            recuperabile dallo storico). Le copie già pubblicate su Teams restano. Non si annulla: per un intervento
            concluso usa «Chiudi intervento».
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="conferma-elimina">Scrivi {intervention.code} per confermare</Label>
          <Input id="conferma-elimina" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertTitle>{error}</AlertTitle>
          </Alert>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Annulla
          </Button>
          <Button variant="destructive" onClick={confirm} disabled={pending || typed.trim() !== intervention.code}>
            {pending ? "Eliminazione…" : "Elimina intervento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type MenuIntervention = Editable & { status: string; current_phase: number };

// Azioni dell'intervento in un solo menu: Modifica e Chiudi/Riapri (admin, PM, TL), Torna alla fase
// precedente (solo admin), Elimina (admin e PM, mai I01). Le finestre di conferma stanno fuori dal
// menu, che chiudendosi smonta il suo contenuto. Senza voci il menu non compare.
export function InterventionMenu({
  projectId,
  intervention,
  canEdit,
  canBack,
  canDelete,
  openSteps,
  documents,
  docsDue,
}: {
  projectId: string;
  intervention: MenuIntervention;
  docsDue?: boolean;
  canEdit: boolean;
  canBack: boolean;
  canDelete: boolean;
  openSteps: string[];
  documents: number;
}) {
  const [dialog, setDialog] = useState<"edit" | "status" | "back" | "delete" | null>(null);
  const isOpen = intervention.status === "aperto";
  const phase = intervention.current_phase;
  if (!canEdit && !canBack && !canDelete) return null;
  const show = (name: typeof dialog) => (value: boolean) => setDialog(value ? name : null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="xs" variant="ghost" />}>
          <MoreHorizontal data-icon="inline-start" />
          Intervento
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto min-w-48">
          {/* Chiuso: nome, natura e date fermi (trigger interventions_closed), si riapre prima. */}
          {canEdit && isOpen && (
            <DropdownMenuItem onClick={() => setDialog("edit")}>
              <Pencil />
              Modifica
            </DropdownMenuItem>
          )}
          {canEdit && (
            <DropdownMenuItem onClick={() => setDialog("status")}>
              {isOpen ? <Archive /> : <ArchiveRestore />}
              {isOpen ? "Chiudi intervento" : "Riapri intervento"}
            </DropdownMenuItem>
          )}
          {canBack && (
            <DropdownMenuItem onClick={() => setDialog("back")}>
              <Undo2 />
              Torna alla Fase {phase - 1}
            </DropdownMenuItem>
          )}
          {canDelete && (
            <>
              {(canEdit || canBack) && <DropdownMenuSeparator />}
              <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
                <Trash2 />
                Elimina intervento
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {canEdit && isOpen && (
        <InterventionDialog
          projectId={projectId}
          intervention={intervention}
          docsDue={docsDue}
          open={dialog === "edit"}
          onOpenChange={show("edit")}
        />
      )}
      {canEdit && (
        <InterventionStatusDialog
          intervention={intervention}
          openSteps={openSteps}
          open={dialog === "status"}
          onOpenChange={show("status")}
        />
      )}
      {canBack && (
        <PhaseChangeButton
          interventionId={intervention.id}
          from={phase}
          to={phase - 1}
          open={dialog === "back"}
          onOpenChange={show("back")}
        />
      )}
      {canDelete && (
        <InterventionDeleteDialog
          projectId={projectId}
          intervention={intervention}
          documents={documents}
          open={dialog === "delete"}
          onOpenChange={show("delete")}
        />
      )}
    </>
  );
}
