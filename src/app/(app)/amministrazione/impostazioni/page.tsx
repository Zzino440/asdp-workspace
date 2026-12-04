import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CardsSkeleton } from "@/components/skeletons";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { aiConfigured } from "@/lib/ai";
import { icescrumConfigured } from "@/lib/icescrum";
import { createClient } from "@/lib/supabase/server";
import { SettingSwitch } from "./setting-switch";

export const metadata = { title: "Impostazioni" };

export default function ImpostazioniPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Impostazioni</h1>
      <Suspense fallback={<CardsSkeleton count={3} />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) notFound();

  const { data } = await supabase.from("app_settings").select("ai_enabled, critical_path_enabled, icescrum_enabled").maybeSingle();
  const configured = aiConfigured();
  const icescrum = icescrumConfigured();

  return (
    <>
    <Card>
      <CardHeader>
        <CardTitle>Funzioni AI</CardTitle>
        <CardDescription>
          {configured
            ? "Proposte di risposta alle domande D[N] nella pagina del documento. Solo dati di prova finché non c'è la DPIA."
            : "Manca la chiave del provider AI (GOOGLE_GENERATIVE_AI_API_KEY) in questo ambiente: le funzioni AI restano spente."}
        </CardDescription>
        <CardAction>
          <SettingSwitch setting="ai" checked={Boolean(data?.ai_enabled)} disabled={!configured} />
        </CardAction>
      </CardHeader>
    </Card>
    <Card>
      <CardHeader>
        <CardTitle>Percorso critico</CardTitle>
        <CardDescription>
          Scheda Percorso critico dei progetti, etichette «Critico» nel Percorso e piano dell&apos;intervento per Claude. Spento, sparisce tutto; durate e date salvate restano.
        </CardDescription>
        <CardAction>
          <SettingSwitch setting="criticalPath" checked={data?.critical_path_enabled !== false} />
        </CardAction>
      </CardHeader>
    </Card>
    <Card>
      <CardHeader>
        <CardTitle>iceScrum</CardTitle>
        <CardDescription>
          {icescrum
            ? "Invio del backlog approvato a iceScrum dalla pagina del CSV e campo «Progetto iceScrum» nelle Impostazioni dei progetti. Spento, sparisce tutto; token collegati e progetti impostati restano."
            : "Mancano l'indirizzo di iceScrum o la chiave per cifrare i token (ICESCRUM_URL, ICESCRUM_TOKEN_KEY) in questo ambiente: l'integrazione resta spenta."}
        </CardDescription>
        <CardAction>
          <SettingSwitch setting="icescrum" checked={Boolean(data?.icescrum_enabled)} disabled={!icescrum} />
        </CardAction>
      </CardHeader>
    </Card>
    </>
  );
}
