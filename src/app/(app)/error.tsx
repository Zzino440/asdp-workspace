"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReportBugDialog } from "@/components/report-bug-dialog";
import { Button, buttonVariants } from "@/components/ui/button";

// Errore imprevisto in una pagina dell'area riservata: la barra laterale resta, la pagina si può
// ricaricare o segnalare. Il codice (digest) è quello dei log del server e parte con la segnalazione.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <h1 className="text-2xl font-semibold">Qualcosa non ha funzionato</h1>
      <p className="text-sm text-muted-foreground">
        La pagina non si è caricata. Spesso GitLab o Microsoft non rispondono per qualche momento: riprova tra poco.
        Se l&apos;errore resta, segnalalo: il codice qui sotto parte insieme alla segnalazione.
      </p>
      {digest && <code className="font-mono text-xs text-muted-foreground">Codice: {digest}</code>}
      <div className="flex gap-2">
        <Button size="sm" onClick={() => retry()}>
          Riprova
        </Button>
        <ReportBugDialog page={pathname} digest={digest ?? undefined} source="errore" variant="outline" />
        <Link href="/progetti" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Torna ai progetti
        </Link>
      </div>
    </div>
  );
}
