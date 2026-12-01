"use client";

import { type FormEvent, useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bug } from "lucide-react";
import { reportBugAction } from "@/app/(app)/segnalazioni/actions";
import type { FormState } from "@/app/(app)/progetti/actions";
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
import { Textarea } from "@/components/ui/textarea";

const initialState: FormState = { error: null };

// «Segnala un problema»: un bug o una pagina che non funziona, per chi amministra l'app. Pagina,
// codice dell'errore, versione e browser partono da soli; l'utente scrive solo cosa è successo.
export function ReportBugDialog({
  page,
  digest,
  source = "app",
  variant = "default",
  control,
}: {
  page: string;
  digest?: string;
  source?: "app" | "errore";
  variant?: "default" | "outline";
  // Aperto da fuori (voce del menu utente): senza il suo pulsante.
  control?: { open: boolean; onOpenChange: (open: boolean) => void };
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = control?.open ?? ownOpen;
  const setOpen = control?.onOpenChange ?? setOwnOpen;
  const [state, formAction, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await reportBugAction({ page, digest, source }, prev, formData);
    if (result.ok) {
      setOpen(false);
      toast.success("Segnalazione inviata.", {
        description: <Link href="/segnalazioni">Vedi le tue segnalazioni</Link>,
      });
    }
    return result;
  }, initialState);
  const [, startTransition] = useTransition();
  // Invio senza il reset automatico del form di React: dopo un errore il testo scritto resta.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.set("user_agent", navigator.userAgent);
    startTransition(() => formAction(data));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!control && (
        <DialogTrigger render={<Button size="sm" variant={variant} />}>
          <Bug data-icon="inline-start" />
          Segnala un problema
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Segnala un problema</DialogTitle>
          <DialogDescription>
            Un errore, una pagina che non si carica, qualcosa che non fa quello che ti aspetti. Lo riceve chi amministra
            l&apos;app.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="bug-what">Cosa è successo</Label>
            <Textarea
              id="bug-what"
              name="what"
              required
              placeholder="Cosa stavi facendo, cosa ti aspettavi e cosa hai visto"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Insieme al testo partono la pagina <code className="font-mono">{page}</code>
            {digest && (
              <>
                , il codice dell&apos;errore <code className="font-mono">{digest}</code>
              </>
            )}
            , la versione dell&apos;app e il browser.
          </p>
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <Button type="submit" disabled={pending} className="self-end">
            {pending ? "Invio…" : "Invia segnalazione"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
