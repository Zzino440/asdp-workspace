"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { connectIceScrumAction } from "../icescrum-actions";

// «Collega iceScrum» dall'intestazione del progetto: il token personale con cui l'app legge sprint e
// storie (lo stesso che serve a «Invia a iceScrum»).
export function IceScrumConnect() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function connect(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const connected = await connectIceScrumAction(token);
      if (connected.error) return setError(connected.error);
      setToken("");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Collega iceScrum
      </Button>
      <Dialog open={open} onOpenChange={(value) => !pending && setOpen(value)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Collega iceScrum</DialogTitle>
            <DialogDescription>
              In iceScrum apri il tuo profilo e copia il token dell&apos;API. L&apos;app lo salva cifrato e legge solo ciò che il
              tuo utente vede in iceScrum.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <Alert variant="destructive">
              <AlertTitle>{error}</AlertTitle>
            </Alert>
          )}
          <form id="icescrum-connect-form" onSubmit={connect} className="flex flex-col gap-2">
            <Label htmlFor="icescrum-connect-token">Token di iceScrum</Label>
            <Input
              id="icescrum-connect-token"
              type="password"
              autoComplete="off"
              value={token}
              onChange={(event) => setToken(event.target.value)}
            />
          </form>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Annulla
            </Button>
            <Button type="submit" form="icescrum-connect-form" disabled={pending || !token.trim()}>
              {pending ? "Collegamento…" : "Collega iceScrum"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
