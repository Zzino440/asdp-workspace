import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ContentSkeleton } from "@/components/skeletons";
import { PageHelp } from "@/components/page-help";
import { myNotifications } from "@/lib/my-notifications";
import { createClient } from "@/lib/supabase/server";
import { NotificationList } from "./notification-list";

export const metadata = { title: "Notifiche" };

// Notifiche: eventi dei documenti che interessano all'utente negli ultimi 30 giorni (chi approva
// sa dei documenti Completi, chi lavora sul tipo di approvazioni, modifiche richieste e risposte).
export default function NotifichePage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">Notifiche</h1>
          <PageHelp page="notifiche" />
        </div>
        <p className="text-sm text-muted-foreground">
          Cosa è successo ai documenti su cui lavori o che approvi, negli ultimi 30 giorni.
        </p>
      </div>
      <Suspense fallback={<ContentSkeleton />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const { items, unread } = await myNotifications(supabase, userId);
  return <NotificationList items={items} unread={unread} />;
}
