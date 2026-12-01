"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BookOpen, Bug, CheckSquare, FolderKanban, LayoutDashboard, Search, Settings, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { ADMIN_SECTIONS } from "@/lib/admin-sections";

const PAGES = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/notifiche", label: "Notifiche", icon: Bell },
  { href: "/approvazioni", label: "Approvazioni", icon: CheckSquare },
  { href: "/progetti", label: "Progetti", icon: FolderKanban },
  { href: "/guida", label: "Guida", icon: BookOpen },
  { href: "/segnalazioni", label: "Segnalazioni", icon: Bug },
  { href: "/preferenze", label: "Preferenze", icon: SlidersHorizontal },
  { href: "/amministrazione", label: "Amministrazione", icon: Settings, adminOnly: true },
  ...ADMIN_SECTIONS.map((s) => ({ href: s.href, label: `Amministrazione → ${s.title}`, icon: Settings, adminOnly: true })),
];

// Ricerca rapida (Ctrl/⌘+K): pagine, progetti, pagine della Guida e ricerca nel testo della Guida.
export function CommandMenu({
  isAdmin,
  projects,
  guide,
}: {
  isAdmin: boolean;
  projects: { id: string; code: string; name: string }[];
  guide: { href: string; titolo: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggle = (value: boolean) => {
    setOpen(value);
    if (!value) setQuery("");
  };
  const go = (href: string) => {
    toggle(false);
    router.push(href);
  };

  return (
    <>
      <Button variant="outline" size="sm" className="ml-auto text-muted-foreground" onClick={() => setOpen(true)}>
        <Search />
        Cerca…
        <kbd className="ml-2 font-mono text-xs">Ctrl K</kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={toggle} title="Ricerca rapida" description="Vai a una pagina, a un progetto o alla Guida.">
        <Command>
          <CommandInput placeholder="Cerca pagine, progetti, Guida…" value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandGroup heading="Vai a">
              {PAGES.filter((p) => isAdmin || !p.adminOnly).map(({ href, label, icon: Icon }) => (
                <CommandItem key={href} value={`pagina ${label}`} onSelect={() => go(href)}>
                  <Icon />
                  {label}
                </CommandItem>
              ))}
            </CommandGroup>
            {projects.length > 0 && (
              <CommandGroup heading="Progetti">
                {projects.map((p) => (
                  <CommandItem key={p.id} value={`progetto ${p.name} ${p.code}`} onSelect={() => go(`/progetti/${p.id}`)}>
                    <FolderKanban />
                    {p.name}
                    <CommandShortcut className="font-mono">{p.code}</CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            <CommandGroup heading="Guida">
              {guide.map((g) => (
                <CommandItem key={g.href} value={`guida ${g.titolo}`} onSelect={() => go(g.href)}>
                  <BookOpen />
                  {g.titolo}
                </CommandItem>
              ))}
            </CommandGroup>
            {query.trim() && (
              // forceMount: resta visibile anche se il testo non corrisponde a nessuna voce.
              <CommandGroup forceMount heading="Cerca">
                <CommandItem forceMount value="cerca nella guida" onSelect={() => go(`/guida/cerca?q=${encodeURIComponent(query.trim())}`)}>
                  <Search />
                  Cerca «{query.trim()}» nel testo della Guida
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
