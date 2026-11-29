"use client";

import { useState, useTransition } from "react";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { confirmProductDocumentAction } from "./actions";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Documento di prodotto da rivedere negli interventi aperti dopo I01: chi lo approva conferma
// «Nessuna modifica per Ixx» senza creare una nuova versione (resta nell'attività del progetto).
export function ProductReview({
  projectId,
  path,
  interventions,
}: {
  projectId: string;
  path: string;
  interventions: { code: string; name: string }[];
}) {
  return interventions.map((i) => <ConfirmButton key={i.code} projectId={projectId} path={path} intervention={i} />);
}

function ConfirmButton({
  projectId,
  path,
  intervention,
}: {
  projectId: string;
  path: string;
  intervention: { code: string; name: string };
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await confirmProductDocumentAction({ projectId, path, intervention: intervention.code });
      if (result.error) setError(result.error);
      else {
        setOpen(false);
        toast.success(`Confermato senza modifiche per ${intervention.code}.`);
      }
    });
  }

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        <CheckCheck />
        Nessuna modifica per {intervention.code}
      </Button>
      <Dialog open={open} onOpenChange={(value) => !pending && setOpen(value)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nessuna modifica per {intervention.code}?</DialogTitle>
            <DialogDescription>
              Confermi che «{intervention.name}» non cambia questo documento di prodotto: il passo «da rivedere» si chiude
              senza una nuova versione. La conferma resta nell&apos;attività del progetto, con il tuo nome. Se invece cambia
              qualcosa, aggiorna il documento e portalo di nuovo a Completo.
            </DialogDescription>
          </DialogHeader>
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
              {pending ? "Salvataggio…" : "Conferma"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
