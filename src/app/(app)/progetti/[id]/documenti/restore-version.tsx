"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { restoreVersionAction } from "./actions";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// «Ripristina questo testo» nella barra di una versione della Cronologia: il testo di allora
// diventa una versione nuova; stato, scadenza e gli altri dettagli restano quelli attuali.
export function RestoreVersion(props: {
  projectId: string;
  path: string;
  commitId: string;
  lastCommitId: string;
  title: string;
  date: string;
  // Il documento è Approvato: salvando torna In corso.
  approved: boolean;
  href: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function restore() {
    startTransition(async () => {
      const response = await restoreVersionAction({
        projectId: props.projectId,
        path: props.path,
        commitId: props.commitId,
        lastCommitId: props.lastCommitId,
        title: props.title.slice(0, 150),
      });
      if (response.error) return setError(response.error);
      toast.success("Testo ripristinato come versione nuova.");
      if (response.warning) toast.warning(response.warning, { duration: 15_000 });
      setOpen(false);
      router.push(props.href);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        <RotateCcw />
        Ripristina questo testo
      </Button>
      <Dialog open={open} onOpenChange={(value) => !pending && setOpen(value)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ripristinare questo testo?</DialogTitle>
            <DialogDescription>
              Il testo torna quello di «{props.title}» ({props.date}) con una versione nuova a tuo nome: le versioni
              successive restano in Cronologia. Stato, scadenza e gli altri dettagli non cambiano.
              {props.approved && " Il documento è Approvato: torna In corso e va approvato di nuovo."}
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
            <Button onClick={restore} disabled={pending}>
              {pending ? "Ripristino…" : "Ripristina"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
