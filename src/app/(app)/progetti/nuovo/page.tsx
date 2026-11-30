import { Suspense } from "react";
import { ContentSkeleton } from "@/components/skeletons";
import { PageHelp } from "@/components/page-help";
import { graphClient, listTeams, microsoftEnabled } from "@/lib/microsoft";
import { createClient } from "@/lib/supabase/server";
import { gitlabCreationEnabled } from "@/lib/workspace";
import { ProjectForm } from "./project-form";

export const metadata = { title: "Nuovo progetto" };

export default function NuovoProgettoPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">Nuovo progetto</h1>
          <PageHelp page="nuovo-progetto" />
        </div>
        <p className="text-sm text-muted-foreground">
          In quattro passi crei il progetto, le repo, il team e il canale Teams. Quello che salti lo completi dopo dalla
          pagina del progetto.
        </p>
      </div>
      <Suspense fallback={<ContentSkeleton rows={4} />}>
        <Form />
      </Suspense>
    </div>
  );
}

// Persone attive (per PM e TL) e, se Microsoft è configurato, i Team dell'utente (null = account
// non collegato).
async function Form() {
  const supabase = await createClient();
  // Creano progetti l'admin e chi ha il permesso (RLS projects_insert): gli altri lo sanno subito, non al quarto passo.
  const { data: canCreate } = await supabase.rpc("can_create_projects");
  if (!canCreate) {
    return (
      <p className="text-sm text-muted-foreground">
        Non hai il permesso di creare progetti. Chiedi a un amministratore di crearlo o di darti il permesso «Può creare
        progetti».
      </p>
    );
  }
  const [{ data: people }, graph] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email").neq("status", "sospeso").order("full_name"),
    microsoftEnabled() ? graphClient(supabase) : null,
  ]);
  const teams = graph ? await listTeams(graph).catch(() => null) : null;

  return (
    <ProjectForm
      parentGroup={gitlabCreationEnabled() ? process.env.GITLAB_PROJECTS_GROUP! : null}
      people={(people ?? []).map((p) => ({ id: p.id as string, name: (p.full_name || p.email) as string, email: p.email as string }))}
      microsoft={microsoftEnabled() ? { teams } : null}
    />
  );
}
