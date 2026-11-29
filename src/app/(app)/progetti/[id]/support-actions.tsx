"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  ExternalLink,
  FilePlus,
  Folder,
  GitBranch,
  Link2,
  MoveRight,
  Pencil,
  SquareArrowOutUpRight,
  Trash2,
} from "lucide-react";
import {
  ConfirmDialog,
  type DroppedFile,
  FolderToolbar,
  joinPath,
  type MenuEntry,
  MenuRow,
  MoveDialog,
  NameDialog,
  type SelectableItem,
  SelectionBar,
  UploadArea,
} from "@/components/file-browser";
import { foldersOf, supportUploadName } from "@/lib/support-paths";
import {
  createSupportFileAction,
  deleteSupportItemsAction,
  moveSupportItemsAction,
  uploadSupportFilesAction,
} from "./documenti/actions";

// Azioni dei file di supporto (asdp/supporto/ su GitLab) sopra i pezzi comuni di file-browser.tsx,
// gli stessi della scheda Teams. Percorsi relativi a supporto/; una cartella finisce con "/".

const parentOf = (path: string) => path.replace(/\/$/, "").split("/").slice(0, -1).join("/");

// Nome di una cartella provvisoria: resta nell'indirizzo senza passare dal server, quindi si
// controlla qui (niente "..", "\" o nomi vuoti). Rinomine e spostamenti li controlla il server.
const folderName = (name: string) => {
  const clean = name.trim().replace(/^\/+|\/+$/g, "").replace(/\s*\/\s*/g, "/");
  return clean && !/\\|(^|\/)\.\.?(\/|$)/.test(clean) ? clean : null;
};

// Corpo di una server action sotto 1 MB: i file si mandano a gruppi, un commit per gruppo.
const GROUP_BYTES = 800 * 1024;
const GROUP_FILES = 50;

// Caricamento nella cartella aperta (file e cartelle trascinati o scelti): solo .md e .txt.
// existing: i file già presenti sotto la cartella, relativi a lei.
export function SupportUploadArea({
  projectId,
  folder,
  folderLabel,
  existing,
  enabled,
  children,
}: {
  projectId: string;
  folder: string;
  folderLabel: string;
  existing: string[];
  enabled: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();

  async function upload(files: DroppedFile[], replace: boolean, progress: (status: string) => void) {
    const failed: string[] = [];
    const groups: { path: string; content: string }[][] = [];
    let size = 0;
    for (const { file, path } of files) {
      if (file.size > GROUP_BYTES) {
        failed.push(`«${path}»: troppo grande (massimo 800 KB).`);
        continue;
      }
      if (!groups.length || groups.at(-1)!.length >= GROUP_FILES || size + file.size > GROUP_BYTES) {
        groups.push([]);
        size = 0;
      }
      groups.at(-1)!.push({ path: joinPath(folder, path), content: await file.text() });
      size += file.size;
    }
    let sent = 0;
    for (const group of groups) {
      progress(files.length > 1 ? `Caricamento ${sent + 1}–${sent + group.length} di ${files.length}…` : "Caricamento…");
      const result = await uploadSupportFilesAction({ projectId, files: group, onExisting: replace ? "replace" : "keep" });
      if (result.error) failed.push(result.error);
      sent += group.length;
    }
    router.refresh();
    return failed;
  }

  // Un .txt diventa .md: "note.txt" va confrontato anche con "note.md".
  const names = existing.flatMap((p) => [p, p.replace(/\.md$/i, ".txt")]);
  return (
    <UploadArea
      enabled={enabled}
      folderLabel={folderLabel}
      existing={names}
      accept={(name) => supportUploadName(name) !== null}
      inputAccept=".md,.txt,text/markdown,text/plain"
      rejected={(skipped) =>
        `Non caricati: ${skipped.map((n) => `«${n}»`).join(", ")}. Qui vanno solo file .md e .txt; gli altri mettili su Teams.`
      }
      replaceHint="Sostituisci salva il nuovo contenuto sullo stesso file: la versione precedente resta nello storico di GitLab. Mantieni entrambi crea una copia con un numero nel nome."
      upload={upload}
    >
      {children}
    </UploadArea>
  );
}

// Barra della cartella: Carica, Nuova cartella (provvisoria: esiste solo nell'indirizzo finché non
// ci si crea o carica un file, perché git non tiene cartelle vuote) e Nuovo file.
// base: URL della scheda, a cui si aggiunge ?supporto=<cartella>.
export function SupportToolbar({ projectId, folder, base }: { projectId: string; folder: string; base: string }) {
  const router = useRouter();
  return (
    <FolderToolbar
      newFolderHint="La cartella diventa reale quando ci crei o trascini il primo file."
      onNewFolder={async (name) => {
        const clean = folderName(name);
        if (!clean) return { error: "Nome non valido: usa lettere, numeri, spazi o trattini; le cartelle si separano con «/»." };
        router.push(`${base}${base.includes("?") ? "&" : "?"}supporto=${encodeURIComponent(joinPath(folder, clean))}`, { scroll: false });
        return { error: null };
      }}
    >
      <NewSupportFile projectId={projectId} folder={folder} />
    </FolderToolbar>
  );
}

// Nuovo file di supporto nella cartella corrente; il nome può contenere sottocartelle ("note/kickoff").
export function NewSupportFile({ projectId, folder }: { projectId: string; folder: string }) {
  const router = useRouter();
  return (
    <NameDialog
      title="Nuovo file di supporto"
      submitLabel="Crea"
      hint="Diventa un file .md; con «/» crei anche le sottocartelle (es. riunioni/kickoff)."
      trigger={
        <>
          <FilePlus /> Nuovo file
        </>
      }
      onSubmit={async (name) => {
        const result = await createSupportFileAction({ projectId, path: folder ? `${folder}/${name}` : name });
        if (!result.error && result.href) router.push(result.href);
        return result;
      }}
    />
  );
}

// Destinazione di un elemento spostato nella cartella target.
const movedTo = (item: SelectableItem, target: string) => `${joinPath(target, item.name)}${item.folder ? "/" : ""}`;

const deleteText = (items: SelectableItem[]) =>
  `${items.length === 1 ? "Sparisce" : "Spariscono"} dalla repo con un commit a tuo nome; ${items.length === 1 ? "resta nello storico di GitLab, da dove si può recuperare" : "restano nello storico di GitLab, da dove si possono recuperare"}.${items.some((i) => i.folder) ? " Con le cartelle si eliminano anche i file che contengono." : ""}`;

// Cartelle per il dialogo Sposta, dai percorsi dei file già caricati (nessuna chiamata).
function useListFolders(paths: string[]) {
  return useCallback(async (path: string) => ({ folders: foldersOf(paths, path) }), [paths]);
}

// Barra della selezione multipla: Sposta ed Elimina di file e cartelle in un solo commit.
export function SupportSelectionBar({
  projectId,
  paths,
  children,
}: {
  projectId: string;
  paths: string[];
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const list = useListFolders(paths);
  const done = <T extends { error: string | null }>(result: T) => {
    if (!result.error) router.refresh();
    return result;
  };
  return (
    <SelectionBar
      rootLabel="File di supporto"
      listFolders={list}
      onMove={async (items, target) =>
        done(await moveSupportItemsAction({ projectId, moves: items.map((i) => ({ from: i.id, to: movedTo(i, target) })) }))
      }
      onDelete={async (items) => done(await deleteSupportItemsAction({ projectId, paths: items.map((i) => i.id) }))}
      deleteDescription={deleteText}
    >
      {children}
    </SelectionBar>
  );
}

// Riga di un file o di una cartella con tasto destro e ⋯. href: la pagina del file o la cartella
// nella scheda; download: il file .md; gitlab: la stessa cosa su GitLab. Senza canEdit solo le voci
// per aprire.
export function SupportRow({
  projectId,
  item,
  href,
  download,
  gitlab,
  canEdit,
  paths,
  className,
  children,
}: {
  projectId: string;
  item: SelectableItem;
  href: string;
  download?: string;
  gitlab?: string;
  canEdit: boolean;
  paths: string[];
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"rename" | "move" | "delete" | null>(null);
  const close = () => setDialog(null);
  const list = useListFolders(paths);
  const move = async (to: string) => {
    const result = await moveSupportItemsAction({ projectId, moves: [{ from: item.id, to }] });
    if (!result.error) router.refresh();
    return result;
  };

  const openEntries: MenuEntry[] = [
    { label: "Apri", icon: item.folder ? <Folder /> : <ExternalLink />, onSelect: () => router.push(href, { scroll: !item.folder }) },
    ...(item.folder
      ? []
      : [
          { label: "Apri in una nuova scheda", icon: <SquareArrowOutUpRight />, onSelect: () => window.open(href, "_blank", "noreferrer") },
          ...(download ? [{ label: "Scarica", icon: <Download />, onSelect: () => window.open(download, "_self") }] : []),
          { label: "Copia link", icon: <Link2 />, onSelect: () => navigator.clipboard.writeText(new URL(href, window.location.origin).href) },
        ]),
    ...(gitlab ? [{ label: "Apri in GitLab", icon: <GitBranch />, onSelect: () => window.open(gitlab, "_blank", "noreferrer") }] : []),
  ];
  const entries: MenuEntry[] = canEdit
    ? [
        { label: "Rinomina", icon: <Pencil />, onSelect: () => setDialog("rename") },
        { label: "Sposta", icon: <MoveRight />, onSelect: () => setDialog("move") },
        { label: "Elimina", icon: <Trash2 />, onSelect: () => setDialog("delete"), destructive: true, separator: true },
      ]
    : [];

  return (
    <>
      <MenuRow openEntries={openEntries} entries={entries} className={className}>
        {children}
      </MenuRow>
      <NameDialog
        open={dialog === "rename"}
        onOpenChange={(open) => !open && close()}
        title={`Rinomina ${item.folder ? "la cartella" : "il file"}`}
        submitLabel="Rinomina"
        defaultValue={item.name}
        hint={item.folder ? undefined : "Il file resta .md; con «/» lo metti in una sottocartella."}
        onSubmit={(name) => move(`${joinPath(parentOf(item.id), name)}${item.folder ? "/" : ""}`)}
      />
      {dialog === "move" && (
        <MoveDialog
          title={`Sposta «${item.name}»`}
          rootLabel="File di supporto"
          listFolders={list}
          onMove={(target) => move(movedTo(item, target))}
          onClose={close}
        />
      )}
      <ConfirmDialog
        open={dialog === "delete"}
        onClose={close}
        title={`Eliminare ${item.folder ? "la cartella" : "il file"} «${item.name}»?`}
        description={deleteText([item])}
        onConfirm={async () => {
          const result = await deleteSupportItemsAction({ projectId, paths: [item.id] });
          if (!result.error) router.refresh();
          return result;
        }}
      />
    </>
  );
}
