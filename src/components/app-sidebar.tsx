"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookOpen, CheckSquare, FolderKanban, LayoutDashboard, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { href: "/notifiche", label: "Notifiche", icon: Bell, adminOnly: false },
  { href: "/progetti", label: "Progetti", icon: FolderKanban, adminOnly: false },
  { href: "/approvazioni", label: "Approvazioni", icon: CheckSquare, adminOnly: false },
  { href: "/guida", label: "Guida", icon: BookOpen, adminOnly: false },
  { href: "/amministrazione", label: "Amministrazione", icon: Settings, adminOnly: true },
];

// Contatori accanto alle voci: notifiche non lette e documenti da approvare.
const COUNT_LABELS: Record<string, string> = { "/notifiche": "non lette", "/approvazioni": "da approvare" };
// Progetti dell'utente elencati sotto «Progetti»; gli altri si raggiungono dalla pagina.
const MAX_PROJECTS = 6;

const ITEM = "flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground";
const ACTIVE = "bg-muted font-medium text-foreground";

export function AppSidebar({
  isAdmin,
  counts,
  projects,
}: {
  isAdmin: boolean;
  counts: Record<string, number>;
  // Progetti aperti di cui l'utente fa parte, in ordine di nome.
  projects: { id: string; code: string; name: string }[];
}) {
  const pathname = usePathname();
  const inProject = (id: string) => pathname.startsWith(`/progetti/${id}`);
  const openProject = projects.slice(0, MAX_PROJECTS).some((p) => inProject(p.id));

  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.filter((item) => isAdmin || !item.adminOnly).map(({ href, label, icon: Icon }) => (
        <Fragment key={href}>
          <Link
            href={href}
            className={cn(ITEM, "px-3 py-2", pathname.startsWith(href) && !(href === "/progetti" && openProject) && ACTIVE)}
          >
            <Icon className="size-4" />
            {label}
            {(counts[href] ?? 0) > 0 && (
              <Badge className="ml-auto" aria-label={`${counts[href]} ${COUNT_LABELS[href]}`}>
                {counts[href]}
              </Badge>
            )}
          </Link>
          {href === "/progetti" &&
            projects.slice(0, MAX_PROJECTS).map((p) => (
              <Link
                key={p.id}
                href={`/progetti/${p.id}`}
                title={p.name}
                className={cn(ITEM, "py-1.5 pr-3 pl-9", inProject(p.id) && ACTIVE)}
              >
                <span className="truncate">{p.name}</span>
                <span className="ml-auto font-mono text-xs font-normal text-muted-foreground">{p.code}</span>
              </Link>
            ))}
          {href === "/progetti" && projects.length > MAX_PROJECTS && (
            <Link href="/progetti" className="py-1 pr-3 pl-9 text-xs text-muted-foreground hover:text-foreground">
              e altri {projects.length - MAX_PROJECTS}
            </Link>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
