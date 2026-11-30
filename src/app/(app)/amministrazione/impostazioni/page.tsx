import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CardsSkeleton } from "@/components/skeletons";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { aiConfigured } from "@/lib/ai";
import { createClient } from "@/lib/supabase/server";
import { AiSwitch } from "./ai-switch";

export const metadata = { title: "Impostazioni" };

export default function ImpostazioniPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Impostazioni</h1>
      <Suspense fallback={<CardsSkeleton count={1} />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) notFound();

  const { data } = await supabase.from("app_settings").select("ai_enabled").maybeSingle();
  const configured = aiConfigured();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Funzioni AI</CardTitle>
        <CardDescription>
          {configured
            ? "Proposte di risposta alle domande D[N] nella pagina del documento. Solo dati di prova finché non c'è la DPIA."
            : "Manca la chiave del provider AI (GOOGLE_GENERATIVE_AI_API_KEY) in questo ambiente: le funzioni AI restano spente."}
        </CardDescription>
        <CardAction>
          <AiSwitch checked={Boolean(data?.ai_enabled)} disabled={!configured} />
        </CardAction>
      </CardHeader>
    </Card>
  );
}
