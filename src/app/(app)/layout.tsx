import { cache, Suspense } from "react";
import { redirect } from "next/navigation";
import { AppSidebar, SidebarResizeRail } from "@/components/app-sidebar";
import { AppTopbar } from "@/components/app-topbar";
import { Sidebar, SidebarHeader, SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { bugReportCounts } from "@/lib/bug-reports";
import { listToApprove } from "@/lib/documents";
import { GUIDA, guidaHref } from "@/lib/guida";
import { myNotifications } from "@/lib/my-notifications";
import { createClient } from "@/lib/supabase/server";
import { APP_VERSION } from "@/lib/version";

// Il guscio della pagina è statico; le parti che leggono la sessione arrivano in streaming
// dietro <Suspense> (requisito di Cache Components in Next 16).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <SidebarProvider className="data-resizing:select-none data-resizing:**:transition-none">
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <div className="flex items-center gap-2 p-1">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
              AW
            </span>
            <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:hidden">ASDP Workspace</span>
            <span className="ml-auto font-mono text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
              v{APP_VERSION}
            </span>
          </div>
        </SidebarHeader>
        {/* Fallback vuoto: AppSidebar legge usePathname(), che sulle route dinamiche
            non è disponibile nel prerender. */}
        <Suspense fallback={null}>
          <SidebarForUser />
        </Suspense>
        <SidebarResizeRail />
      </Sidebar>
      {/* min-w-0: senza, il contenuto largo (tabelle di un documento) allarga la pagina oltre lo schermo. */}
      <SidebarInset className="min-w-0">
        <Suspense fallback={<div className="h-12 border-b" />}>
          <TopbarForUser />
        </Suspense>
        <div className="min-w-0 flex-1 p-8">{children}</div>
      </SidebarInset>
      <Toaster position="bottom-right" />
    </SidebarProvider>
  );
}

// Dati del guscio letti una volta per richiesta, condivisi da sidebar e barra alta.
const loadShell = cache(async () => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) redirect("/login");

  const [{ data: profile }, toApprove, notifications, bugs, { data: memberships }, { data: visible }] = await Promise.all([
    supabase.from("profiles").select("full_name, email, is_admin").eq("id", userId).single(),
    listToApprove(supabase),
    myNotifications(supabase, userId),
    bugReportCounts(supabase, userId),
    supabase.from("project_members").select("projects(id, code, name, status)").eq("user_id", userId),
    // Tutti i progetti che l'utente può vedere (RLS): nomi per il percorso e per la ricerca rapida.
    supabase.from("projects").select("id, code, name").order("name"),
  ]);
  // Progetti aperti di cui l'utente fa parte, sotto «Tutti i progetti».
  // Relazione molti-a-uno: PostgREST restituisce un oggetto, i tipi non generati un array.
  type Project = { id: string; code: string; name: string; status: string };
  const myProjects = (memberships ?? [])
    .map((m) => m.projects as unknown as Project | null)
    .filter((p): p is Project => p !== null && p.status !== "chiuso")
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ id, code, name }) => ({ id, code, name }));

  return {
    user: { name: profile?.full_name || profile?.email || "", email: profile?.email ?? "" },
    isAdmin: profile?.is_admin ?? false,
    counts: {
      "/notifiche": notifications.unread,
      "/approvazioni": toApprove.length,
      "/segnalazioni": bugs.answers,
      "/amministrazione": profile?.is_admin ? bugs.fresh : 0,
    },
    myProjects,
    projects: visible ?? [],
  };
});

async function SidebarForUser() {
  const { user, isAdmin, counts, myProjects } = await loadShell();
  return <AppSidebar user={user} isAdmin={isAdmin} counts={counts} projects={myProjects} />;
}

async function TopbarForUser() {
  const { isAdmin, projects } = await loadShell();
  return (
    <AppTopbar
      isAdmin={isAdmin}
      projects={projects}
      guide={GUIDA.map(({ slug, titolo }) => ({ href: guidaHref(slug), titolo }))}
    />
  );
}
