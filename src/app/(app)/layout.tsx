import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { listToApprove } from "@/lib/documents";
import { myNotifications } from "@/lib/my-notifications";
import { createClient } from "@/lib/supabase/server";
import { APP_VERSION } from "@/lib/version";
import { logout } from "../login/actions";

// Il guscio della pagina è statico; la parte che legge la sessione arriva in streaming
// dietro <Suspense> (requisito di Cache Components in Next 16).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r bg-muted/30 p-4">
        <div className="flex items-baseline justify-between px-3">
          <span className="text-sm font-semibold">ASDP Workspace</span>
          <span className="font-mono text-xs text-muted-foreground">v{APP_VERSION}</span>
        </div>
        {/* Fallback vuoto: AppSidebar legge usePathname(), che sulle route dinamiche
            non è disponibile nel prerender. */}
        <Suspense fallback={null}>
          <SidebarForUser />
        </Suspense>
      </aside>
      <main className="min-w-0 flex-1 p-8">{children}</main>
      <Toaster position="bottom-right" />
    </div>
  );
}

async function SidebarForUser() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) redirect("/login");

  const [{ data: profile }, toApprove, notifications, { data: memberships }] = await Promise.all([
    supabase.from("profiles").select("full_name, email, is_admin").eq("id", userId).single(),
    listToApprove(supabase),
    myNotifications(supabase, userId),
    supabase.from("project_members").select("projects(id, code, name, status)").eq("user_id", userId),
  ]);
  // Progetti aperti di cui l'utente fa parte, sotto la voce «Progetti».
  // Relazione molti-a-uno: PostgREST restituisce un oggetto, i tipi non generati un array.
  type Project = { id: string; code: string; name: string; status: string };
  const projects = (memberships ?? [])
    .map((m) => m.projects as unknown as Project | null)
    .filter((p): p is Project => p !== null && p.status !== "chiuso")
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <AppSidebar
        isAdmin={profile?.is_admin ?? false}
        counts={{ "/notifiche": notifications.unread, "/approvazioni": toApprove.length }}
        projects={projects.map(({ id, code, name }) => ({ id, code, name }))}
      />
      <div className="mt-auto flex flex-col gap-2 px-3 text-sm">
        <span className="truncate font-medium">{profile?.full_name || profile?.email}</span>
        <div className="flex items-center gap-2">
          <Link href="/preferenze" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Preferenze
          </Link>
          <form action={logout}>
            <Button type="submit" variant="outline" size="sm">
              Esci
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}
