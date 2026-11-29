import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  Download,
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Folder,
  Presentation,
} from "lucide-react";
import { cn } from "cn";
import { CopyLinkButton } from "@/components/copy-link-button";
import { buttonVariants } from "@/components/ui/button";
import { TableCell, TableHead } from "@/components/ui/table";
import { fullDateTime, modifiedLabel } from "@/lib/time";

// Pezzi comuni ai navigatori di file della scheda File (Teams/SharePoint e file di supporto su GitLab):
// lato server le tabelle, in file-browser.tsx le parti interattive.

// Icona per tipo di file, dall'estensione.
export function FileIcon({ item }: { item: { name: string; folder?: unknown } }) {
  if (item.folder) return <Folder className="size-4 shrink-0 text-muted-foreground" />;
  const ext = item.name.split(".").pop()?.toLowerCase() ?? "";
  const Icon = ["doc", "docx", "pdf", "txt", "md", "rtf"].includes(ext)
    ? FileText
    : ["xls", "xlsx", "csv"].includes(ext)
      ? FileSpreadsheet
      : ["ppt", "pptx"].includes(ext)
        ? Presentation
        : ["png", "jpg", "jpeg", "gif", "svg", "webp"].includes(ext)
          ? FileImage
          : File;
  return <Icon className="size-4 shrink-0 text-muted-foreground" />;
}

// URL della scheda con i parametri dati (quelli vuoti si tolgono); base può avere già una query.
export function queryHref(base: string, query: Record<string, string | undefined>) {
  const search = new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => Boolean(e[1]))).toString();
  return search ? `${base}${base.includes("?") ? "&" : "?"}${search}` : base;
}

// Cartelle sempre prima dei file; dentro ciascun gruppo per value (numeri o testo, in italiano).
export function sortFoldersFirst<T>(rows: T[], folder: (row: T) => boolean, value: (row: T) => string | number, desc: boolean) {
  return [...rows].sort((a, b) => {
    if (folder(a) !== folder(b)) return folder(a) ? -1 : 1;
    const x = value(a);
    const y = value(b);
    const order =
      typeof x === "number" && typeof y === "number"
        ? x - y
        : String(x).localeCompare(String(y), "it", { numeric: true, sensitivity: "base" });
    return desc ? -order : order;
  });
}

// Percorso della cartella aperta: radice, sottocartelle e, durante una ricerca, i risultati.
export function PathNav({
  root,
  segments,
  query,
}: {
  root: { label: string; href: string };
  segments: { name: string; href: string }[];
  query?: string;
}) {
  return (
    <nav aria-label="Percorso" className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-sm">
      <Link href={root.href} scroll={false} className="font-medium hover:underline">
        {root.label}
      </Link>
      {segments.map((segment, i) => (
        <span key={i} className="flex items-center gap-1">
          <ChevronRight className="size-3.5 text-muted-foreground" />
          <Link href={segment.href} scroll={false} className="hover:underline">
            {segment.name}
          </Link>
        </span>
      ))}
      {query && (
        <span className="flex items-center gap-1 text-muted-foreground">
          <ChevronRight className="size-3.5" />
          Risultati per «{query}»
        </span>
      )}
    </nav>
  );
}

// Colonna «Cartella» dei risultati di ricerca: la cartella del file, da aprire.
export function FolderCell({ href, label }: { href: string; label: string }) {
  return (
    <TableCell className="hidden truncate md:table-cell">
      <Link href={href} scroll={false} title={label} className="text-muted-foreground hover:underline">
        {label}
      </Link>
    </TableCell>
  );
}

// Colonne «Modificato da» e «Modificato»; title: il tooltip della data, di default data e ora complete.
export function ModifiedCells({ by, at, title }: { by: string | null | undefined; at: string; title?: string }) {
  return (
    <>
      <TableCell className="hidden truncate text-muted-foreground lg:table-cell">{by ?? "—"}</TableCell>
      <TableCell className="hidden truncate text-muted-foreground sm:table-cell" title={title ?? fullDateTime(at)}>
        {modifiedLabel(at)}
      </TableCell>
    </>
  );
}

// Scarica e Copia link della riga di un file; per una cartella restano invisibili, così le colonne
// non si spostano.
export function FileButtons({ download, link }: { download?: string; link?: string }) {
  return (
    <div className={cn("flex gap-0.5", !download && "invisible")}>
      <a href={download} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label="Scarica" title="Scarica">
        <Download />
      </a>
      <CopyLinkButton url={link ?? ""} />
    </div>
  );
}

// Intestazione ordinabile, a tre stati: crescente → decrescente → nessun ordinamento.
// href riceve il nuovo ordinamento (undefined = nessuno) e il verso.
export function SortHead({
  label,
  active,
  desc,
  href,
  className,
}: {
  label: string;
  active: boolean;
  desc: boolean;
  href: (sort: { reset: boolean; desc: boolean }) => string;
  className?: string;
}) {
  const reset = active && desc;
  const Icon = !active ? ArrowUpDown : desc ? ArrowDown : ArrowUp;
  return (
    <TableHead className={className} aria-sort={active ? (desc ? "descending" : "ascending") : undefined}>
      <Link
        href={href({ reset, desc: active && !desc })}
        scroll={false}
        title={reset ? "Togli ordinamento" : active ? "Ordina decrescente" : "Ordina crescente"}
        className={cn("inline-flex items-center gap-1 hover:text-foreground", !active && "text-muted-foreground")}
      >
        {label}
        <Icon className={cn("size-3.5", !active && "opacity-50")} />
      </Link>
    </TableHead>
  );
}
