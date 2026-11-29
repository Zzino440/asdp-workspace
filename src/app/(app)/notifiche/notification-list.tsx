"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { NotificationProject } from "@/lib/my-notifications";
import { NOTIFICATION_LABELS, type Notification, type NotificationKind } from "@/lib/notifications";
import { markRead, toggleRead } from "./actions";

type Item = Notification & { id: number; projects: NotificationProject; intervention: string | null; unread: boolean };

const ALL = "tutti";
const dateFormat = new Intl.DateTimeFormat("it-IT", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Rome" });
const hrefOf = (item: Item) =>
  `/progetti/${item.project_id}/documenti/${item.path.split("/").map(encodeURIComponent).join("/")}`;

function Filter(props: { label: string; value: string; items: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <Select items={props.items} value={props.value} onValueChange={(v) => props.onChange(String(v))}>
      <SelectTrigger aria-label={props.label} className="w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {props.items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// Aprire la pagina non segna niente come letto, così chi passa di qui di sfuggita ritrova le
// notifiche nuove. Una notifica diventa letta aprendo il documento, con il suo pulsante o con
// «Segna tutte come lette»; il pulsante la rimette anche da leggere (vince l'ultima azione).
// Nuove e lette in due sezioni, per data; ricerca e filtri in memoria, salvati nell'URL.
export function NotificationList({ items, unread }: { items: Item[]; unread: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [pending, startTransition] = useTransition();
  const [toggling, startToggle] = useTransition();

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nessuna notifica negli ultimi 30 giorni.</p>;
  }

  // Filtri nell'URL: tornando indietro da un documento restano come erano.
  const update = (changes: Record<string, string | null>) => {
    // Dall'URL attuale, non da `params`: una replace precedente può non essere ancora arrivata al render.
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const projects = [...new Map(items.map((i) => [i.projects.code, i.projects.name])).entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([code, name]) => ({ value: code, label: `${name} · ${code}` }));
  const kinds = (Object.keys(NOTIFICATION_LABELS) as NotificationKind[])
    .filter((kind) => items.some((i) => i.kind === kind))
    .map((kind) => ({ value: kind, label: NOTIFICATION_LABELS[kind] }));
  const project = projects.some((p) => p.value === params.get("progetto")) ? params.get("progetto")! : ALL;
  const kind = kinds.some((k) => k.value === params.get("tipo")) ? params.get("tipo")! : ALL;

  const q = query.trim().toLowerCase();
  const visible = items
    .filter((i) => project === ALL || i.projects.code === project)
    .filter((i) => kind === ALL || i.kind === kind)
    .filter(
      (i) =>
        !q ||
        [i.title, i.detail ?? "", i.projects.name, i.projects.code, i.author_name].some((v) => v.toLowerCase().includes(q)),
    );
  const fresh = visible.filter((i) => i.unread);
  const read = visible.filter((i) => !i.unread);

  const card = (item: Item) => (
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
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              update({ q: e.target.value.trim() || null });
            }}
            placeholder="Cerca per documento, progetto o autore"
            aria-label="Cerca notifiche"
            className="pl-8"
          />
        </div>
        {projects.length > 1 && (
          <Filter
            label="Progetto"
            value={project}
            items={[{ value: ALL, label: "Tutti i progetti" }, ...projects]}
            onChange={(v) => update({ progetto: v === ALL ? null : v })}
          />
        )}
        <Filter
          label="Tipo"
          value={kind}
          items={[{ value: ALL, label: "Tutti i tipi" }, ...kinds]}
          onChange={(v) => update({ tipo: v === ALL ? null : v })}
        />
      </div>

      {visible.length === 0 && <p className="text-sm text-muted-foreground">Nessuna notifica con questi filtri.</p>}
      {fresh.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-medium">
              Nuove <span className="text-muted-foreground">— {fresh.length}</span>
            </h2>
            <Button variant="outline" size="sm" disabled={pending} onClick={() => startTransition(() => markRead())}>
              {pending ? "Segno come lette…" : `Segna tutte come lette (${unread})`}
            </Button>
          </div>
          {fresh.map(card)}
        </section>
      )}
      {read.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">
            Lette <span className="text-muted-foreground">— {read.length}</span>
          </h2>
          {read.map(card)}
        </section>
      )}
    </div>
  );
}
