"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookOpen, Bug, CheckSquare, ChevronRight, ChevronsUpDown, FolderKanban, LayoutDashboard, LogOut, Settings, SlidersHorizontal } from "lucide-react";
import { cn } from "cn";
import { logout } from "@/app/login/actions";
import { ADMIN_SECTIONS } from "@/lib/admin-sections";
import { ReportBugDialog } from "@/components/report-bug-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";

type Item = { href: string; label: string; icon: typeof Bell };

// Voci raggruppate come nelle app moderne; i progetti hanno un gruppo loro (sotto).
const LAVORO: Item[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/notifiche", label: "Notifiche", icon: Bell },
  { href: "/approvazioni", label: "Approvazioni", icon: CheckSquare },
];
const ALTRO: Item[] = [
  { href: "/guida", label: "Guida", icon: BookOpen },
  { href: "/segnalazioni", label: "Segnalazioni", icon: Bug },
];

// Contatori accanto alle voci: notifiche non lette, documenti da approvare, risposte alle proprie
// segnalazioni e, per l'admin, segnalazioni nuove.
const COUNT_LABELS: Record<string, string> = {
  "/notifiche": "non lette",
  "/approvazioni": "da approvare",
  "/segnalazioni": "risposte nuove",
  "/amministrazione": "segnalazioni nuove",
};
// Progetti dell'utente elencati sotto «Progetti»; gli altri si raggiungono dalla pagina.
const MAX_PROJECTS = 6;
const PROJECTS_OPEN_KEY = "asdp-sidebar-projects-open";
// Sezioni di Amministrazione sotto la voce: chiuse finché l'admin non le apre o entra in una di esse.
const ADMIN_OPEN_KEY = "asdp-sidebar-admin-open";

export function AppSidebar({
  user,
  isAdmin,
  counts,
  projects,
}: {
  user: { name: string; email: string };
  isAdmin: boolean;
  counts: Record<string, number>;
  // Progetti aperti di cui l'utente fa parte, in ordine di nome.
  projects: { id: string; code: string; name: string }[];
}) {
  const pathname = usePathname();
  // Il guscio è statico e parte aperto: chi aveva chiuso la sidebar la ritrova chiusa (cookie
  // scritto da SidebarProvider), leggendolo qui invece che con cookies() nel layout.
  const { setOpen, setOpenMobile } = useSidebar();
  useEffect(() => {
    if (document.cookie.split("; ").includes("sidebar_state=false")) setOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al primo caricamento
  }, []);
  // Su mobile il menu è un pannello che monta questa sidebar all'apertura: si chiude solo
  // quando la pagina cambia, non al montaggio.
  const shownPath = useRef(pathname);
  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);
  // Elenco dei miei progetti richiudibile; la scelta resta su questo browser.
  const [projectsOpen, setProjectsOpen] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage esiste solo sul client
    if (localStorage.getItem(PROJECTS_OPEN_KEY) === "false") setProjectsOpen(false);
  }, []);
  const toggleProjects = () => {
    localStorage.setItem(PROJECTS_OPEN_KEY, String(!projectsOpen));
    setProjectsOpen(!projectsOpen);
  };
  const inProject = (id: string) => pathname.startsWith(`/progetti/${id}`);
  const shown = projects.slice(0, MAX_PROJECTS);
  // Con l'elenco chiuso, dentro un progetto resta attiva «Tutti i progetti».
  const openProject = projectsOpen && shown.some((p) => inProject(p.id));
  const inAdmin = pathname.startsWith("/amministrazione");
  const [adminOpen, setAdminOpen] = useState(false);
  useEffect(() => {
    // Entrando in Amministrazione l'elenco si apre senza cambiare la scelta salvata.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage esiste solo sul client
    if (inAdmin || localStorage.getItem(ADMIN_OPEN_KEY) === "true") setAdminOpen(true);
  }, [inAdmin]);
  const toggleAdmin = () => {
    localStorage.setItem(ADMIN_OPEN_KEY, String(!adminOpen));
    setAdminOpen(!adminOpen);
  };

  const badge = (href: string, className?: string) =>
    (counts[href] ?? 0) > 0 && (
      <SidebarMenuBadge
        className={cn(
          "rounded-4xl bg-primary text-primary-foreground peer-hover/menu-button:text-primary-foreground peer-data-active/menu-button:text-primary-foreground",
          className,
        )}
        aria-label={`${counts[href]} ${COUNT_LABELS[href]}`}
      >
        {counts[href]}
      </SidebarMenuBadge>
    );

  const menu = (items: Item[]) =>
    items.map(({ href, label, icon: Icon }) => (
      <SidebarMenuItem key={href}>
        <SidebarMenuButton render={<Link href={href} />} isActive={pathname.startsWith(href)} tooltip={label}>
          <Icon />
          <span>{label}</span>
        </SidebarMenuButton>
        {badge(href)}
      </SidebarMenuItem>
    ));

  return (
    <>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Lavoro</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{menu(LAVORO)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Progetti</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<Link href="/progetti" />}
                  isActive={pathname.startsWith("/progetti") && !openProject}
                  tooltip="Tutti i progetti"
                >
                  <FolderKanban />
                  <span>Tutti i progetti</span>
                </SidebarMenuButton>
                {shown.length > 0 && (
                  <SidebarMenuAction
                    onClick={toggleProjects}
                    aria-expanded={projectsOpen}
                    aria-label={projectsOpen ? "Nascondi i miei progetti" : "Mostra i miei progetti"}
                    title={projectsOpen ? "Nascondi i miei progetti" : "Mostra i miei progetti"}
                  >
                    <ChevronRight className={projectsOpen ? "rotate-90 transition-transform" : "transition-transform"} />
                  </SidebarMenuAction>
                )}
                {shown.length > 0 && projectsOpen && (
                  <SidebarMenuSub>
                    {shown.map((p) => (
                      <SidebarMenuSubItem key={p.id}>
                        <SidebarMenuSubButton render={<Link href={`/progetti/${p.id}`} title={p.name} />} isActive={inProject(p.id)}>
                          {/* Il componente stock tronca solo l'ultimo span: qui va troncato il nome,
                              il codice resta intero. */}
                          <span className="min-w-0 flex-1 truncate">{p.name}</span>
                          <span className="shrink-0 font-mono text-xs text-muted-foreground">{p.code}</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                    {projects.length > MAX_PROJECTS && (
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton render={<Link href="/progetti" />} size="sm" className="text-muted-foreground">
                          e altri {projects.length - MAX_PROJECTS}
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    )}
                  </SidebarMenuSub>
                )}
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              {menu(ALTRO)}
              {isAdmin && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    render={<Link href="/amministrazione" />}
                    isActive={inAdmin && !adminOpen}
                    tooltip="Amministrazione"
                  >
                    <Settings />
                    <span>Amministrazione</span>
                  </SidebarMenuButton>
                  <SidebarMenuAction
                    onClick={toggleAdmin}
                    aria-expanded={adminOpen}
                    aria-label={adminOpen ? "Nascondi le sezioni" : "Mostra le sezioni"}
                    title={adminOpen ? "Nascondi le sezioni" : "Mostra le sezioni"}
                  >
                    <ChevronRight className={adminOpen ? "rotate-90 transition-transform" : "transition-transform"} />
                  </SidebarMenuAction>
                  {/* Il numero delle segnalazioni nuove va sulla sottovoce; a elenco chiuso resta qui. */}
                  {!adminOpen && badge("/amministrazione", "right-7")}
                  {adminOpen && (
                    <SidebarMenuSub>
                      {ADMIN_SECTIONS.map((s) => (
                        <SidebarMenuSubItem key={s.href}>
                          <SidebarMenuSubButton render={<Link href={s.href} />} isActive={pathname.startsWith(s.href)}>
                            <span>{s.title}</span>
                          </SidebarMenuSubButton>
                          {s.href === "/amministrazione/segnalazioni" && badge("/amministrazione", "top-1")}
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  )}
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <UserMenu user={user} />
      </SidebarFooter>
    </>
  );
}

// In basso: chi sei, e il menu con Preferenze, Guida, Segnala un problema ed Esci.
function UserMenu({ user }: { user: { name: string; email: string } }) {
  // «Segnala un problema» si apre sulla pagina in cui si è: è quella che parte con la segnalazione.
  const pathname = usePathname();
  const [reportOpen, setReportOpen] = useState(false);
  const initials = user.name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  const avatar = (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-medium">
      {initials}
    </span>
  );
  const who = (
    <span className="grid min-w-0 flex-1 text-left leading-tight">
      <span className="truncate font-medium">{user.name}</span>
      <span className="truncate text-xs text-muted-foreground">{user.email}</span>
    </span>
  );

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" tooltip={user.name} />}>
            {avatar}
            {who}
            <ChevronsUpDown className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-2 font-normal text-foreground">
                {avatar}
                {who}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/preferenze" />}>
              <SlidersHorizontal />
              Preferenze
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/guida" />}>
              <BookOpen />
              Guida
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setReportOpen(true)}>
              <Bug />
              Segnala un problema
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => logout()}>
              <LogOut />
              Esci
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <ReportBugDialog page={pathname} control={{ open: reportOpen, onOpenChange: setReportOpen }} />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

// Larghezza della sidebar scelta dall'utente trascinandone il bordo (come in Claude e Notion);
// un clic senza trascinare la apre o la chiude. Resta in localStorage, su questo browser.
const WIDTH_KEY = "asdp-sidebar-width";
const MIN_WIDTH = 200;
const MAX_WIDTH = 420;

function setWidth(wrapper: HTMLElement, px: number) {
  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, px));
  wrapper.style.setProperty("--sidebar-width", `${width}px`);
  return width;
}

export function SidebarResizeRail() {
  const { state, toggleSidebar } = useSidebar();
  const ref = useRef<HTMLButtonElement>(null);
  // true se l'ultimo pointerdown è diventato un trascinamento: il clic che segue non apre né chiude.
  const dragged = useRef(false);
  const wrapper = () => ref.current?.closest<HTMLElement>("[data-slot=sidebar-wrapper]") ?? null;

  useEffect(() => {
    const saved = Number(localStorage.getItem(WIDTH_KEY));
    const el = wrapper();
    if (saved && el) setWidth(el, saved);
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    const el = wrapper();
    if (!el || state === "collapsed" || event.button !== 0) return;
    const startX = event.clientX;
    const startWidth = el.querySelector("[data-slot=sidebar-gap]")!.getBoundingClientRect().width;
    let moved = false;
    dragged.current = false;
    // Durante il trascinamento niente transizioni: la sidebar segue il puntatore.
    el.dataset.resizing = "";
    const onMove = (e: PointerEvent) => {
      if (Math.abs(e.clientX - startX) > 3) moved = dragged.current = true;
      if (moved) setWidth(el, startWidth + e.clientX - startX);
    };
    const onUp = (e: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      delete el.dataset.resizing;
      if (moved) localStorage.setItem(WIDTH_KEY, String(setWidth(el, startWidth + e.clientX - startX)));
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <button
      ref={ref}
      type="button"
      tabIndex={-1}
      aria-label="Trascina per allargare il menu, clic per aprirlo o chiuderlo"
      title="Trascina per allargare · clic per aprire o chiudere"
      onPointerDown={onPointerDown}
      onClick={() => {
        if (!dragged.current) toggleSidebar();
        dragged.current = false;
      }}
      className="absolute inset-y-0 -right-2 z-20 hidden w-4 cursor-col-resize after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 hover:after:bg-sidebar-border sm:flex group-data-[collapsible=icon]:cursor-e-resize"
    />
  );
}
