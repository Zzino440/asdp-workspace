"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookOpen, CheckSquare, ChevronsUpDown, FolderKanban, LayoutDashboard, LogOut, Settings, SlidersHorizontal } from "lucide-react";
import { logout } from "@/app/login/actions";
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
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";

type Item = { href: string; label: string; icon: typeof Bell; adminOnly?: boolean };

// Voci raggruppate come nelle app moderne; i progetti hanno un gruppo loro (sotto).
const LAVORO: Item[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/notifiche", label: "Notifiche", icon: Bell },
  { href: "/approvazioni", label: "Approvazioni", icon: CheckSquare },
];
const ALTRO: Item[] = [
  { href: "/guida", label: "Guida", icon: BookOpen },
  { href: "/amministrazione", label: "Amministrazione", icon: Settings, adminOnly: true },
];

// Contatori accanto alle voci: notifiche non lette e documenti da approvare.
const COUNT_LABELS: Record<string, string> = { "/notifiche": "non lette", "/approvazioni": "da approvare" };
// Progetti dell'utente elencati sotto «Progetti»; gli altri si raggiungono dalla pagina.
const MAX_PROJECTS = 6;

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
  const inProject = (id: string) => pathname.startsWith(`/progetti/${id}`);
  const shown = projects.slice(0, MAX_PROJECTS);
  const openProject = shown.some((p) => inProject(p.id));

  const menu = (items: Item[]) => (
    <SidebarMenu>
      {items
        .filter((item) => isAdmin || !item.adminOnly)
        .map(({ href, label, icon: Icon }) => (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton render={<Link href={href} />} isActive={pathname.startsWith(href)} tooltip={label}>
              <Icon />
              <span>{label}</span>
            </SidebarMenuButton>
            {(counts[href] ?? 0) > 0 && (
              <SidebarMenuBadge
                className="rounded-4xl bg-primary text-primary-foreground peer-hover/menu-button:text-primary-foreground peer-data-active/menu-button:text-primary-foreground"
                aria-label={`${counts[href]} ${COUNT_LABELS[href]}`}
              >
                {counts[href]}
              </SidebarMenuBadge>
            )}
          </SidebarMenuItem>
        ))}
    </SidebarMenu>
  );

  return (
    <>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Lavoro</SidebarGroupLabel>
          <SidebarGroupContent>{menu(LAVORO)}</SidebarGroupContent>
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
                  <SidebarMenuSub>
                    {shown.map((p) => (
                      <SidebarMenuSubItem key={p.id}>
                        <SidebarMenuSubButton render={<Link href={`/progetti/${p.id}`} title={p.name} />} isActive={inProject(p.id)}>
                          <span>{p.name}</span>
                          <span className="ml-auto font-mono text-xs text-muted-foreground">{p.code}</span>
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
          <SidebarGroupContent>{menu(ALTRO)}</SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <UserMenu user={user} />
      </SidebarFooter>
    </>
  );
}

// In basso: chi sei, e il menu con Preferenze, Guida ed Esci.
function UserMenu({ user }: { user: { name: string; email: string } }) {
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
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => logout()}>
              <LogOut />
              Esci
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
