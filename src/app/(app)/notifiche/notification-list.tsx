"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { interventionLabelOfPath } from "@/lib/interventions";
import type { NotificationProject } from "@/lib/my-notifications";
import { NOTIFICATION_LABELS, type Notification } from "@/lib/notifications";
import { markRead } from "./actions";

type Item = Notification & { projects: NotificationProject; unread: boolean };

const dateFormat = new Intl.DateTimeFormat("it-IT", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Rome" });
const hrefOf = (item: Item) =>
  `/progetti/${item.project_id}/documenti/${item.path.split("/").map(encodeURIComponent).join("/")}`;

// L'elenco resta quello della prima apertura: segnare come lette aggiorna il contatore della barra
// laterale, ma le notifiche nuove restano evidenziate finché l'utente è sulla pagina.
export function NotificationList({ items, unread }: { items: Item[]; unread: number }) {
  const [shown] = useState(items);
  useEffect(() => {
    if (unread > 0) void markRead();
  }, [unread]);

  if (shown.length === 0) {
    return <p className="text-sm text-muted-foreground">Nessuna notifica negli ultimi 30 giorni.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {shown.map((item) => (
        <div
          key={`${item.created_at}/${item.path}/${item.kind}`}
          className={cn("flex flex-col gap-1 rounded-lg border p-4", item.unread && "border-primary bg-primary/10")}
        >
          <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {item.projects.name} · {item.projects.code}
            {interventionLabelOfPath(item.path) ? ` · ${interventionLabelOfPath(item.path)}` : ""}
            <Badge variant={item.kind === "request_changes" || item.kind === "revoke" ? "destructive" : "secondary"}>
              {NOTIFICATION_LABELS[item.kind]}
            </Badge>
            {item.unread && <span className="font-medium text-primary">Nuova</span>}
          </span>
          <Link href={hrefOf(item)} className="font-medium hover:underline">
            {item.title}
          </Link>
          {item.detail && <span className="text-sm whitespace-pre-line">{item.detail}</span>}
          <span className="text-xs text-muted-foreground">
            {item.author_name} · {dateFormat.format(new Date(item.created_at))}
          </span>
        </div>
      ))}
    </div>
  );
}
