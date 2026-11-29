"use client";

import { useCallback, useState } from "react";
import { Download, ExternalLink, FileText, Folder, History, Link2, MoveRight, Pencil, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  ConfirmDialog,
  type DroppedFile,
  FolderToolbar as SharedToolbar,
  type MenuEntry,
  MenuRow,
  MoveDialog,
  NameDialog,
  RowMenuButton,
  SelectionBar as SharedSelectionBar,
  UploadArea as SharedUploadArea,
} from "@/components/file-browser";
import {
  deleteFile,
  deleteFiles,
  listFolders,
  moveFile,
  moveFiles,
  newFolder,
  refreshFiles,
  renameFile,
  startNewVersion,
  startUpload,
} from "../file-actions";
import { VersionsSheet } from "./file-versions";

// Gestione dei file Teams nella card (7b), sopra i pezzi comuni di file-browser.tsx. Agisce come
// l'utente: se su Teams non può scrivere, SharePoint rifiuta e il messaggio compare qui.

type Target = { projectId: string; locationId: string };

// Pezzi multipli di 320 KiB, come chiede Graph per le sessioni di caricamento.
const CHUNK = 320 * 1024 * 10;

// Il file va dal browser direttamente a SharePoint: l'uploadUrl è già autorizzato.
async function sendFile(uploadUrl: string, file: File, onProgress: (sent: number) => void) {
  for (let start = 0; start < file.size || start === 0; start += CHUNK) {
    const end = Math.min(start + CHUNK, file.size);
    const response = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Range": `bytes ${start}-${end - 1}/${file.size}` },
      body: file.slice(start, end),
    });
    if (!response.ok) throw new Error(`SharePoint ${response.status}`);
    onProgress(end);
    if (file.size === 0) break;
  }
}

const join = (...parts: string[]) => parts.filter(Boolean).join("/");

// Cartelle da creare per i file di una cartella trascinata, dalla più esterna ("a", "a/b"…).
const foldersToCreate = (files: DroppedFile[]) =>
  [
    ...new Set(
      files.flatMap((f) => {
        const parts = f.path.split("/").slice(0, -1);
        return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
      }),
    ),
  ].sort((a, b) => a.split("/").length - b.split("/").length);

// Caricamento nella cartella aperta: bottone «Carica» e trascinamento di file e cartelle.
// fileNames: i file (non le cartelle) già presenti, per chiedere se sostituirli.
export function UploadArea({
  projectId,
  locationId,
  folder,
  folderLabel,
  fileNames,
  enabled,
  children,
}: Target & { folder: string; folderLabel: string; fileNames: string[]; enabled: boolean; children: React.ReactNode }) {
  async function upload(files: DroppedFile[], replace: boolean, progress: (status: string) => void) {
    const failed: string[] = [];
    // Le cartelle trascinate si creano prima dei file; se esistono già Graph rifiuta e va bene così.
    for (const dir of foldersToCreate(files)) {
      const slash = dir.lastIndexOf("/");
      await newFolder(projectId, locationId, join(folder, dir.slice(0, Math.max(slash, 0))), dir.slice(slash + 1));
    }
    for (const [i, { file, path }] of files.entries()) {
      const label = files.length > 1 ? `${i + 1}/${files.length} ` : "";
      progress(`Caricamento ${label}«${file.name}»…`);
      const result = await startUpload(projectId, locationId, join(folder, path.split("/").slice(0, -1).join("/")), file.name, replace);
      if (result.error || !result.uploadUrl) {
        failed.push(result.error ?? file.name);
        continue;
      }
      try {
        await sendFile(result.uploadUrl, file, (sent) =>
          progress(`Caricamento ${label}«${file.name}» ${Math.round((sent / Math.max(file.size, 1)) * 100)}%`),
        );
      } catch {
        failed.push(`«${file.name}»: caricamento interrotto, riprova.`);
      }
    }
    await refreshFiles();
    return failed;
  }

  return (
    <SharedUploadArea
      enabled={enabled}
      folderLabel={folderLabel}
      existing={fileNames}
      replaceHint="Sostituisci carica una nuova versione: nome e link restano, SharePoint tiene la versione precedente. Mantieni entrambi crea una copia con un numero nel nome."
      upload={upload}
    >
      {children}
    </SharedUploadArea>
  );
}

export function FolderToolbar({ projectId, locationId, folder }: Target & { folder: string }) {
  return <SharedToolbar onNewFolder={(name) => newFolder(projectId, locationId, folder, name)} />;
}

type RowItem = { id: string; name: string; folder: boolean; driveId: string; webUrl: string };
type Action = "versions" | "version" | "rename" | "move" | "delete";

// Il ⋯ della riga apre le stesse azioni del tasto destro (le voci di ItemRow).
export const ItemActions = RowMenuButton;

// Riga di un file o di una cartella: tasto destro come su SharePoint (Apri, Scarica, Copia link
// e le azioni del ⋯). openHref: la cartella nella card; i file si aprono in Office web.
export function ItemRow({
  projectId,
  locationId,
  item,
  openHref,
  documentHref,
  className,
  children,
}: Target & { item: RowItem; openHref?: string; documentHref?: string; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Action | null>(null);
  const close = () => setDialog(null);
  const list = useCallback((path: string) => listFolders(projectId, locationId, path), [projectId, locationId]);
  const kind = item.folder ? "la cartella" : "il file";
  const download = `/api/microsoft/download?drive=${encodeURIComponent(item.driveId)}&item=${encodeURIComponent(item.id)}`;

  const openEntries: MenuEntry[] = [
    {
      label: "Apri",
      icon: item.folder ? <Folder /> : <ExternalLink />,
      onSelect: () =>
        item.folder && openHref ? router.push(openHref, { scroll: false }) : window.open(item.webUrl, "_blank", "noreferrer"),
    },
    ...(documentHref ? [{ label: "Apri il documento ASDP", icon: <FileText />, onSelect: () => router.push(documentHref) }] : []),
    ...(item.folder
      ? []
      : [
          { label: "Scarica", icon: <Download />, onSelect: () => window.open(download, "_self") },
          { label: "Copia link", icon: <Link2 />, onSelect: () => navigator.clipboard.writeText(item.webUrl) },
        ]),
  ];
  const entries: MenuEntry[] = [
    ...(item.folder
      ? []
      : [
          { label: "Cronologia versioni", icon: <History />, onSelect: () => setDialog("versions") },
          { label: "Carica nuova versione", icon: <Upload />, onSelect: () => setDialog("version") },
        ]),
    { label: "Rinomina", icon: <Pencil />, onSelect: () => setDialog("rename") },
    { label: "Sposta", icon: <MoveRight />, onSelect: () => setDialog("move") },
    { label: "Elimina", icon: <Trash2 />, onSelect: () => setDialog("delete"), destructive: true, separator: true },
  ];

  return (
    <>
      <MenuRow openEntries={openEntries} entries={entries} className={className}>
        {children}
      </MenuRow>

      {dialog === "versions" && (
        <VersionsSheet projectId={projectId} locationId={locationId} item={item} onClose={close} />
      )}
      {dialog === "version" && (
        <NewVersionDialog projectId={projectId} locationId={locationId} item={item} onClose={close} />
      )}
      <NameDialog
        open={dialog === "rename"}
        onOpenChange={(open) => !open && close()}
        title={`Rinomina ${kind}`}
        submitLabel="Rinomina"
        defaultValue={item.name}
        onSubmit={(name, force) => renameFile(projectId, locationId, item.id, name, force)}
      />
      {dialog === "move" && (
        <MoveDialog
          title={`Sposta «${item.name}»`}
          rootLabel="Cartella del progetto"
          listFolders={list}
          onMove={(target, force) => moveFile(projectId, locationId, item.id, target, force)}
          onClose={close}
        />
      )}
      <ConfirmDialog
        open={dialog === "delete"}
        onClose={close}
        title={`Eliminare ${kind} «${item.name}»?`}
        description={`Va nel cestino del sito SharePoint del Team, da dove si può recuperare.${item.folder ? " Con la cartella si eliminano anche i file che contiene." : ""}`}
        onConfirm={(force) => deleteFile(projectId, locationId, item.id, force)}
      />
    </>
  );
}

// Nuova versione di un file: il file scelto ne sostituisce il contenuto, nome e link restano.
// Stessa estensione obbligatoria, altrimenti per esempio un PDF finirebbe in un .docx.
function NewVersionDialog({
  projectId,
  locationId,
  item,
  onClose,
}: Target & { item: { id: string; name: string }; onClose: () => void }) {
  const dot = item.name.lastIndexOf(".");
  const extension = dot > 0 ? item.name.slice(dot).toLowerCase() : "";
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function upload() {
    if (!file) return;
    if (extension && !file.name.toLowerCase().endsWith(extension)) {
      return setError(`Scegli un file ${extension}: il nome resta «${item.name}».`);
    }
    setUploading(true);
    setError(null);
    const result = await startNewVersion(projectId, locationId, item.id);
    try {
      if (result.error || !result.uploadUrl) throw new Error(result.error ?? "Caricamento non riuscito.");
      await sendFile(result.uploadUrl, file, (sent) =>
        setStatus(`Caricamento ${Math.round((sent / Math.max(file.size, 1)) * 100)}%`),
      );
    } catch {
      setStatus(null);
      setUploading(false);
      return setError(result.error ?? "Caricamento interrotto, riprova.");
    }
    await refreshFiles();
    onClose();
  }

  return (
    <Dialog open onOpenChange={(value) => !value && !uploading && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nuova versione di «{item.name}»</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Il file scelto sostituisce il contenuto: nome e link restano, SharePoint tiene la versione precedente nella
          cronologia delle versioni.
        </p>
        <Input
          type="file"
          accept={extension || undefined}
          aria-label="File"
          disabled={uploading}
          onChange={(e) => {
            setError(null);
            setFile(e.currentTarget.files?.[0] ?? null);
          }}
        />
        {status && <p className="text-sm text-muted-foreground">{status}</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={uploading} onClick={onClose}>
            Annulla
          </Button>
          <Button disabled={!file || uploading} onClick={upload}>
            {uploading ? "Attendi…" : "Carica"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Barra della selezione multipla: Sposta ed Elimina sui file Teams scelti.
export function SelectionBar({ projectId, locationId, children }: Target & { children?: React.ReactNode }) {
  const list = useCallback((path: string) => listFolders(projectId, locationId, path), [projectId, locationId]);
  return (
    <SharedSelectionBar
      rootLabel="Cartella del progetto"
      listFolders={list}
      onMove={(items, target, force) => moveFiles(projectId, locationId, items.map((i) => i.id), target, force)}
      onDelete={(items, force) => deleteFiles(projectId, locationId, items.map((i) => i.id), force)}
      deleteDescription={(items) =>
        `Va${items.length === 1 ? "" : "nno"} nel cestino del sito SharePoint del Team, da dove si può recuperare.${items.some((i) => i.folder) ? " Con le cartelle si eliminano anche i file che contengono." : ""}`
      }
    >
      {children}
    </SharedSelectionBar>
  );
}
