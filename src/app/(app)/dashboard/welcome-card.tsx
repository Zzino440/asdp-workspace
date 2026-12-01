import { Suspense } from "react";
import Link from "next/link";
import { guidaHref } from "@/lib/guida";
import { getPreferences } from "@/lib/preferences";
import { DismissWelcomeButton } from "./dismiss-welcome-button";

const link = "text-primary underline-offset-4 hover:underline";

// Scheda di benvenuto: i primi passi per chi entra la prima volta. Resta finché l'utente non la
// chiude («Ho capito») o non spegne gli aiuti in Preferenze.
export function WelcomeCard() {
  return (
    <Suspense fallback={null}>
      <Card />
    </Suspense>
  );
}

async function Card() {
  const { showHelp, welcomeDismissed } = await getPreferences();
  if (!showHelp || welcomeDismissed) return null;
  return (
    <section aria-label="Benvenuto" className="flex flex-col gap-3 rounded-lg border border-primary bg-primary/10 p-4">
      <h2 className="text-lg font-semibold">Benvenuto in ASDP Workspace</h2>
      <p className="text-sm">Qui vivono i documenti ASDP dei tuoi progetti. Per partire bastano tre passi:</p>
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
        <li>
          <span className="font-medium">Capisci il metodo.</span> Leggi{" "}
          <Link href={guidaHref("")} className={link}>
            Cos&apos;è ASDP
          </Link>{" "}
          e{" "}
          <Link href={guidaHref("percorso")} className={link}>
            Il percorso in 5 fasi
          </Link>
          .
        </li>
        <li>
          <span className="font-medium">Collega Claude.</span> I documenti si scrivono con Claude:{" "}
          <Link href={guidaHref("collegare-claude")} className={link}>
            come collegarlo
          </Link>
          .
        </li>
        <li>
          <span className="font-medium">Parti dai tuoi progetti.</span> Qui sotto ogni progetto mostra il passo da
          cui partire: il suo pulsante ti porta nel punto giusto. Li trovi tutti in{" "}
          <Link href="/progetti" className={link}>
            Progetti
          </Link>
          .
        </li>
      </ol>
      <p className="text-sm">In ogni pagina il ? accanto al titolo spiega cosa stai guardando.</p>
      <div className="flex flex-wrap items-center gap-3">
        <DismissWelcomeButton />
        <span className="text-xs text-muted-foreground">
          Puoi spegnere gli aiuti in{" "}
          <Link href="/preferenze" className="underline hover:text-foreground">
            Preferenze
          </Link>
          .
        </span>
      </div>
    </section>
  );
}
