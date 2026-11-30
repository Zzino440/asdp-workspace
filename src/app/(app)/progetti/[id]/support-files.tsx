import Link from "next/link";
import { ExternalLink } from "lucide-react";
import {
  FileButtons,
  FileIcon,
  FolderCell,
  ModifiedCells,
  PathNav,
  queryHref,
  SortHead,
  sortFoldersFirst,
} from "@/components/file-table";
import { buttonVariants } from "@/components/ui/button";
import { FileSelection, RowCheckbox, RowMenuButton, SelectAllCheckbox } from "@/components/file-browser";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { documentLevel, listDocuments, searchSupportFiles } from "@/lib/documents";
import { SUPPORT_FOLDER, SUPPORT_TYPE } from "@/lib/document-type";
import { fathomEnabled } from "@/lib/fathom";
import { MEETINGS_FOLDER } from "@/lib/meeting-file";
import { childOf } from "@/lib/support-paths";
import { createClient } from "@/lib/supabase/server";
import { FathomImport } from "./fathom-import";
import { FileSearch } from "./file-search";
import { gitlabHref } from "./project-data";
import { SupportRow, SupportSelectionBar, SupportToolbar, SupportUploadArea } from "./support-actions";

export type SupportParams = { supporto?: string; cerca?: string; ordina?: string; verso?: string };

type Row = {
  name: string;
  folder: boolean;
  // Percorso completo nella repo (file) o relativo a supporto/ (cartella).
  path: string;
  // Cartella del file relativa a supporto/ (colonna «Cartella» dei risultati di ricerca).
  parent: string;
  count?: number;
  modifiedAt: string;
  modifiedBy: string | null;
};

// File di supporto del progetto: Markdown liberi nella cartella supporto/ della repo documenti,
// fuori dal flusso ASDP. Elenco dall'indice; le cartelle sono quelle dei percorsi dei file, come in
// git. La ricerca guarda i nomi nell'indice e il contenuto con la ricerca di GitLab.
export async function SupportFiles({
  projectId,
  docsRoot,
  gitlabPath,
  gitlabBranch,
  params,
  base,
}: {
  projectId: string;
  docsRoot: string;
  gitlabPath: string;
  gitlabBranch: string;
  params: SupportParams;
  // URL della scheda con la fonte scelta: i link aggiungono solo cartella, ricerca e ordinamento.
  base: string;
}) {
  const supabase = await createClient();
  const query = params.cerca?.trim() ?? "";
  const [documents, level, { data: events }, contentMatches] = await Promise.all([
    listDocuments(supabase, projectId),
    documentLevel(supabase, projectId, SUPPORT_TYPE),
    supabase
      .from("document_events")
      .select("path, author_name, created_at")
      .eq("project_id", projectId)
      .eq("document_type", SUPPORT_TYPE)
      .order("created_at", { ascending: false })
      .limit(500),
    query ? searchSupportFiles(supabase, projectId, query) : null,
  ]);
  const canEdit = level === "edit" || level === "approve";
  const root = `${docsRoot.replace(/\/?$/, "/")}${SUPPORT_FOLDER}`;
  const folder = (params.supporto ?? "").replace(/^\/+|\/+$/g, "");
  const prefix = folder ? `${folder}/` : "";

  // Ultimo salvataggio di ogni file (attività dell'app e push): autore e data.
  const lastEvent = new Map<string, { author: string; at: string }>();
  for (const e of events ?? []) if (!lastEvent.has(e.path)) lastEvent.set(e.path, { author: e.author_name, at: e.created_at });

  const files = documents
    .filter((d) => d.document_type === SUPPORT_TYPE && d.path.startsWith(root))
    .map((d) => {
      const event = lastEvent.get(d.path);
      const relative = d.path.slice(root.length);
      return {
        path: d.path,
        relative,
        parent: relative.split("/").slice(0, -1).join("/"),
        modifiedAt: event?.at ?? d.indexed_at,
        modifiedBy: event?.author ?? null,
      };
    });

  const rows: Row[] = [];
  if (query) {
    // Risultati nella cartella aperta e nelle sottocartelle: nome del file o contenuto.
    const text = query.toLowerCase();
    const inContent = new Set(contentMatches ?? []);
    for (const f of files) {
      const name = f.relative.split("/").pop()!;
      if (f.relative.startsWith(prefix) && (name.toLowerCase().includes(text) || inContent.has(f.path))) {
        rows.push({ name, folder: false, path: f.path, parent: f.parent, modifiedAt: f.modifiedAt, modifiedBy: f.modifiedBy });
      }
    }
  } else {
    // Contenuto della cartella aperta: i file diretti e una riga per sottocartella.
    const folders = new Map<string, Row>();
    for (const f of files) {
      const child = childOf(f.relative, folder);
      if (!child) continue;
      if (!child.folder) {
        rows.push({ name: child.name, folder: false, path: f.path, parent: f.parent, modifiedAt: f.modifiedAt, modifiedBy: f.modifiedBy });
        continue;
      }
      const current = folders.get(child.name);
      if (!current) {
        folders.set(child.name, {
          name: child.name,
          folder: true,
          path: `${prefix}${child.name}`,
          parent: folder,
          count: 1,
          modifiedAt: f.modifiedAt,
          modifiedBy: f.modifiedBy,
        });
      } else {
        current.count! += 1;
        if (f.modifiedAt > current.modifiedAt) Object.assign(current, { modifiedAt: f.modifiedAt, modifiedBy: f.modifiedBy });
      }
    }
    rows.push(...folders.values());
  }

  const sortKey = params.ordina === "nome" || params.ordina === "modificato" ? params.ordina : null;
  const desc = sortKey !== null && params.verso === "desc";
  const sorted = sortFoldersFirst(rows, (r) => r.folder, (r) => (sortKey === "modificato" ? r.modifiedAt : r.name), desc);

  const href = (q: Record<string, string | undefined>) => queryHref(base, q);
  const folderHref = (path: string) => href({ supporto: path || undefined });
  const documentHref = (path: string) => `/progetti/${projectId}/documenti/${path.split("/").map(encodeURIComponent).join("/")}`;
  const downloadHref = (path: string) =>
    `/api/documents/export?project=${projectId}&path=${encodeURIComponent(path)}&format=md`;
  const sortHead = (key: "nome" | "modificato", label: string, className?: string) => (
    <SortHead
      label={label}
      className={className}
      active={sortKey === key}
      desc={desc}
      href={(sort) =>
        href({
          supporto: folder || undefined,
          cerca: query || undefined,
          ordina: sort.reset ? undefined : key,
          verso: sort.desc ? "desc" : undefined,
        })
      }
    />
  );
  const segments = folder.split("/").filter(Boolean);
  const gitlab = gitlabHref(`${gitlabPath}/-/tree/${gitlabBranch}/${root}${folder}`);
  // Percorsi relativi a supporto/: per il dialogo Sposta e, sotto la cartella aperta, per chiedere
  // se sostituire i file caricati con lo stesso nome. id della riga: cartella con "/" finale.
  const paths = files.map((f) => f.relative);
  const existing = paths.filter((p) => p.startsWith(prefix)).map((p) => p.slice(prefix.length));
  const items = sorted.map((row) => ({ id: row.folder ? `${row.path}/` : row.path.slice(root.length), name: row.name, folder: row.folder }));
  const columns = (canEdit ? 1 : 0) + (query ? 5 : 4);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <PathNav
          root={{ label: "File di supporto", href: folderHref("") }}
          segments={segments.map((name, i) => ({ name, href: folderHref(segments.slice(0, i + 1).join("/")) }))}
          query={query}
        />
        <FileSearch base={base} keep={folder ? { supporto: folder } : {}} query={query} />
        {/* Trascrizioni delle riunioni da Fathom, nella cartella riunioni/ (solo con la funzione attiva). */}
        {canEdit && !query && fathomEnabled() && (
          <FathomImport projectId={projectId} folderHref={folderHref(MEETINGS_FOLDER.slice(SUPPORT_FOLDER.length, -1))} />
        )}
        {gitlab && (
          <a href={gitlab} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ExternalLink /> Apri in GitLab
          </a>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        Note, checklist e appunti in Markdown nella repo documenti ({root}), fuori dal flusso ASDP: niente stato né
        approvazione. Li modifica ogni membro del progetto, anche Claude.
      </p>

      <FileSelection key={`${folder}/${query}`} items={items}>
        <SupportUploadArea
          projectId={projectId}
          folder={folder}
          folderLabel={segments.at(-1) ?? "File di supporto"}
          existing={existing}
          enabled={canEdit && !query}
        >
          {canEdit && (
            <SupportSelectionBar projectId={projectId} paths={paths}>
              {!query && <SupportToolbar projectId={projectId} folder={folder} base={base} />}
            </SupportSelectionBar>
          )}
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                {canEdit && (
                  <TableHead className="w-8">
                    <SelectAllCheckbox />
                  </TableHead>
                )}
                {sortHead("nome", "Nome")}
                {query && <TableHead className="hidden w-48 md:table-cell">Cartella</TableHead>}
                <TableHead className="hidden w-44 lg:table-cell">Modificato da</TableHead>
                {sortHead("modificato", "Modificato", "hidden w-36 sm:table-cell")}
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((row, i) => (
                <SupportRow
                  key={row.path}
                  projectId={projectId}
                  item={items[i]}
                  href={row.folder ? folderHref(row.path) : documentHref(row.path)}
                  download={row.folder ? undefined : downloadHref(row.path)}
                  gitlab={
                    gitlabHref(`${gitlabPath}/-/${row.folder ? "tree" : "blob"}/${gitlabBranch}/${row.folder ? `${root}${row.path}` : row.path}`) ??
                    undefined
                  }
                  canEdit={canEdit}
                  paths={paths}
                  className="has-data-checked:bg-muted/50"
                >
                  {canEdit && (
                    <TableCell className="w-8">
                      <RowCheckbox id={items[i].id} name={row.name} />
                    </TableCell>
                  )}
                  <TableCell>
                    <Link
                      href={row.folder ? folderHref(row.path) : documentHref(row.path)}
                      scroll={!row.folder}
                      title={row.name}
                      className="flex items-center gap-2 hover:underline"
                    >
                      <FileIcon item={row} />
                      <span className="truncate">{row.name}</span>
                      {row.folder && <span className="shrink-0 text-xs text-muted-foreground">{row.count} file</span>}
                    </Link>
                  </TableCell>
                  {query && <FolderCell href={folderHref(row.parent)} label={row.parent || "File di supporto"} />}
                  <ModifiedCells by={row.modifiedBy} at={row.modifiedAt} />
                  <TableCell>
                    <div className="flex justify-end gap-0.5">
                      <FileButtons
                        download={row.folder ? undefined : downloadHref(row.path)}
                        link={row.folder ? folderHref(row.path) : documentHref(row.path)}
                      />
                      <RowMenuButton />
                    </div>
                  </TableCell>
                </SupportRow>
              ))}
              {sorted.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columns} className="text-muted-foreground">
                    {query
                      ? contentMatches === null
                        ? "Nessun file con questo nome in questa cartella (la ricerca nel contenuto ora non risponde)."
                        : "Nessun file trovato in questa cartella."
                      : folder
                        ? "Cartella nuova: diventa reale quando ci crei o trascini il primo file."
                        : canEdit
                          ? "Ancora nessun file di supporto: creane uno o trascina qui file .md e .txt, anche intere cartelle."
                          : "Ancora nessun file di supporto."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </SupportUploadArea>
      </FileSelection>
    </div>
  );
}
