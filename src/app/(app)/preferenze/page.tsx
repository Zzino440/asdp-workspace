import { Suspense } from "react";
import { CardsSkeleton } from "@/components/skeletons";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getPreferences } from "@/lib/preferences";
import { HelpSwitch, ShowWelcomeButton } from "./help-controls";

export const metadata = { title: "Preferenze" };

// Preferenze personali dell'utente: valgono solo per lui, su ogni dispositivo.
export default function PreferenzePage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Preferenze</h1>
        <p className="text-sm text-muted-foreground">Valgono solo per te, su ogni dispositivo.</p>
      </div>
      <Suspense fallback={<CardsSkeleton />}>
        <Preferences />
      </Suspense>
    </div>
  );
}

async function Preferences() {
  const { showHelp, welcomeDismissed } = await getPreferences();
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Mostra aiuti e suggerimenti</CardTitle>
          <CardDescription>
            Il ? accanto ai titoli delle pagine e la scheda di benvenuto nella Dashboard. La Guida resta sempre nel
            menu.
          </CardDescription>
          <CardAction>
            <HelpSwitch checked={showHelp} />
          </CardAction>
        </CardHeader>
      </Card>
      {showHelp && welcomeDismissed && (
        <Card>
          <CardHeader>
            <CardTitle>Scheda di benvenuto</CardTitle>
            <CardDescription>L&apos;hai chiusa: puoi rimetterla in cima alla Dashboard.</CardDescription>
            <CardAction>
              <ShowWelcomeButton />
            </CardAction>
          </CardHeader>
        </Card>
      )}
    </>
  );
}
