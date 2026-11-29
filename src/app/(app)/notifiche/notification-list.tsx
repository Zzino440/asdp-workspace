"use client";

import { useTransition } from "react";
import Link from "next/link";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { NotificationProject } from "@/lib/my-notifications";
import { NOTIFICATION_LABELS, type Notification } from "@/lib/notifications";
import { markRead, toggleRead } from "./actions";

type Item = Notification & { id: number; projects: NotificationProject; intervention: string | null; unread: boolean };

const dateFormat = new Intl.DateTimeFormat("it-IT", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Rome" });
const hrefOf = (item: Item) =>
  `/progetti/${item.project_id}/documenti/${item.path.split("/").map(encodeURIComponent).join("/")}`;

// Aprire la pagina non segna niente come letto, così chi passa di qui di sfuggita ritrova le
// notifiche nuove. Una notifica diventa letta aprendo il documento, con il suo pulsante o con
// «Segna tutte come lette»; il pulsante la rimette anche da leggere (vince l'ultima azione).
export function NotificationList({ items, unread }: { items: Item[]; unread: number }) {
  const [pending, startTransition] = useTransition();
  const [toggling, startToggle] = useTransition();

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nessuna notifica negli ultimi 30 giorni.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {unread > 0 && (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          disabled={pending}
          onClick={() => startTransition(() => markRead())}
        >
          {pending ? "Segno come lette…" : `Segna tutte come lette (${unread})`}
        </Button>
      )}
      {items.map((item) => (
        <div
          key={item.id}
          className={cn("flex flex-col gap-1 rounded-lg border p-4", item.unread && "border-primary bg-primary/10")}
        >
          <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {item.projects.name} · {item.projects.code}
            {item.intervention ? ` · ${item.intervention}` : ""}
            <Badge variant={item.kind === "request_changes" || item.kind === "revoke" ? "destructive" : "secondary"}>
              {NOTIFICATION_LABELS[item.kind]}
            </Badge>
            {item.unread && <span className="font-medium text-primary">Nuova</span>}
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              disabled={pending || toggling}
              onClick={() => startToggle(() => toggleRead(item.id, !item.unread))}
            >
              {item.unread ? "Segna come letta" : "Segna come non letta"}
            </Button>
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
