"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CommandMenu } from "@/components/command-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";

type Project = { id: string; code: string; name: string };

// Nomi delle sezioni nel percorso; i segmenti non elencati (id, schede, cartelle) lo chiudono.
const LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  notifiche: "Notifiche",
  approvazioni: "Approvazioni",
  preferenze: "Preferenze",
  progetti: "Progetti",
  nuovo: "Nuovo progetto",
  guida: "Guida",
  cerca: "Cerca",
  amministrazione: "Amministrazione",
  utenti: "Utenti",
  permessi: "Ruoli e permessi",
  impostazioni: "Impostazioni",
  frizioni: "Frizioni",
  segnalazioni: "Segnalazioni",
};

// Percorso dalla sezione alla pagina: si ferma al progetto (le sue schede e i documenti hanno
// già la navigazione nella pagina) e alla pagina della Guida.
function crumbs(pathname: string, projects: Project[], guide: { href: string; titolo: string }[]) {
  const parts = pathname.split("/").filter(Boolean);
  const out: { href: string; label: string }[] = [];
  for (const [i, part] of parts.entries()) {
    const href = `/${parts.slice(0, i + 1).join("/")}`;
    if (parts[0] === "progetti" && i === 1 && part !== "nuovo") {
      out.push({ href, label: projects.find((p) => p.id === part)?.name ?? "Progetto" });
      break;
    }
    if (parts[0] === "guida" && i === 1 && part !== "cerca") {
      out.push({ href, label: guide.find((g) => g.href === href)?.titolo ?? "Guida" });
      break;
    }
    const label = LABELS[part];
    if (!label) break;
    out.push({ href, label });
  }
  return out;
}

export function AppTopbar({
  isAdmin,
  projects,
  guide,
}: {
  isAdmin: boolean;
  projects: Project[];
  guide: { href: string; titolo: string }[];
}) {
  const pathname = usePathname();
  const items = crumbs(pathname, projects, guide);

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" title="Apri o chiudi il menu (Ctrl+B)" />
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          {items.map((item, i) => (
            <Fragment key={item.href}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem className="min-w-0">
                {i === items.length - 1 ? (
                  <BreadcrumbPage className="truncate">{item.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={item.href} />} className="truncate">
                    {item.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <CommandMenu isAdmin={isAdmin} projects={projects} guide={guide} />
    </header>
  );
}
