"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Plus } from "lucide-react";
import { createIntervention, deleteIntervention, type FormState, setInterventionStatus, updateIntervention } from "../actions";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NATURE_LABELS } from "@/lib/labels";

type Editable = { id: string; code: string; name: string; nature: string; start_date: string | null; end_date: string | null };
type State = FormState & { code?: string };

const natureItems = Object.entries(NATURE_LABELS).map(([value, label]) => ({ value, label }));
const initialState: State = { error: null };

// Nuovo intervento (senza intervention) o modifica di nome, natura e date (admin, PM o TL; RLS).
// Dopo la creazione il Percorso passa al nuovo intervento.
export function InterventionDialog({ projectId, intervention }: { projectId: string; intervention?: Editable }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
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
      <DialogTrigger render={<Button size="xs" variant={intervention ? "ghost" : "outline"} />}>
        {intervention ? <Pencil data-icon="inline-start" /> : <Plus data-icon="inline-start" />}
        {intervention ? "Modifica" : "Nuovo intervento"}
      </DialogTrigger>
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
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <Button type="submit" disabled={pending} className="self-end">
            {pending ? "Salvataggio…" : intervention ? "Salva" : "Apri intervento"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Chiude o riapre un intervento con conferma. I passi aperti non bloccano la chiusura: si avvisa.
export function InterventionStatusButton({
  intervention,
  openSteps,
}: {
  intervention: { id: string; code: string; status: string };
  openSteps: string[];
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const closing = intervention.status === "aperto";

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
    <>
      <Button
        size="xs"
        variant="ghost"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        {closing ? "Chiudi intervento" : "Riapri intervento"}
      </Button>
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
    </>
  );
}

// Elimina un intervento (non I01) con i suoi documenti, scrivendo il codice per confermare (admin
// o PM). Dopo, il Percorso torna all'intervento di default.
export function InterventionDeleteButton({
  projectId,
  intervention,
  documents,
}: {
  projectId: string;
  intervention: { id: string; code: string; name: string };
  documents: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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
    <>
      <Button
        size="xs"
        variant="ghost"
        onClick={() => {
          setTyped("");
          setError(null);
          setOpen(true);
        }}
      >
        Elimina intervento
      </Button>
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
    </>
  );
}
