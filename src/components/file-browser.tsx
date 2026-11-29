"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { ChevronRight, Folder, FolderPlus, MoreHorizontal, MoveRight, Trash2, Upload, X } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { TableRow } from "@/components/ui/table";
import { isSystemFile } from "@/lib/support-paths";

// Pezzi comuni ai navigatori di file della scheda File, con le azioni passate da chi li usa:
// Teams/SharePoint (progetti/[id]/file-manager.tsx) e file di supporto su GitLab
// (progetti/[id]/support-actions.tsx). Una modifica qui vale per entrambi.

// Esito di un'azione dei dialoghi: un errore da mostrare o niente. locked: file bloccato da Office,
// il dialogo offre «Procedi comunque», che ripete l'azione con force.
export type DialogResult = { error?: string | null; locked?: boolean };

// Unisce parti di un percorso relativo saltando quelle vuote ("", "a" → "a").
export const joinPath = (...parts: string[]) => parts.filter(Boolean).join("/");

// File da caricare: path relativo alla cartella aperta, con le sottocartelle di una cartella trascinata.
export type DroppedFile = { file: File; path: string };

// --- Caricamento: bottone «Carica» e trascinamento dal computer sulla card ---

type Pending = { files: DroppedFile[]; existing: string[] };

const UploadContext = createContext<{
  pick: () => void;
  busy: boolean;
  status: string | null;
  error: string | null;
} | null>(null);

function useUpload() {
  const context = useContext(UploadContext);
  if (!context) throw new Error("UploadArea mancante");
  return context;
}

// Trascinamento di file dal computer (non di testo o link della pagina).
const hasFiles = (e: DragEvent | React.DragEvent) => e.dataTransfer?.types.includes("Files") ?? false;

const readEntries = (reader: FileSystemDirectoryReader) =>
  new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
const entryFile = (entry: FileSystemFileEntry) => new Promise<File>((resolve, reject) => entry.file(resolve, reject));

// Tutti i file di una cartella trascinata, sottocartelle comprese. readEntries restituisce le voci
// a blocchi (circa 100 in Chrome): si chiama finché torna vuoto.
async function directoryFiles(directory: FileSystemDirectoryEntry, prefix: string, out: DroppedFile[]) {
  const reader = directory.createReader();
  for (let batch = await readEntries(reader); batch.length; batch = await readEntries(reader)) {
    for (const entry of batch) {
      if (entry.isDirectory) await directoryFiles(entry as FileSystemDirectoryEntry, `${prefix}${entry.name}/`, out);
      else if (!isSystemFile(entry.name)) out.push({ file: await entryFile(entry as FileSystemFileEntry), path: `${prefix}${entry.name}` });
    }
  }
}

// File e cartelle rilasciati. Le voci vanno lette subito nel drop, prima di ogni await: dopo il
// DataTransfer non è più leggibile.
function droppedEntries(dataTransfer: DataTransfer) {
  const entries = [...dataTransfer.items]
    .filter((item) => item.kind === "file")
    .map((item) => ({ entry: item.webkitGetAsEntry(), file: item.getAsFile() }));
  return (async () => {
    const files: DroppedFile[] = [];
    for (const { entry, file } of entries) {
      if (entry?.isDirectory) await directoryFiles(entry as FileSystemDirectoryEntry, `${entry.name}/`, files);
      else if (file && !isSystemFile(file.name)) files.push({ file, path: file.name });
    }
    return files;
  })();
}

// Avvolge barra e tabella della cartella aperta: con enabled i file (e le cartelle) trascinati sulla
// card si caricano lì. Mentre si trascina nella finestra la card mostra dove rilasciare; fuori dalla
// card il rilascio è bloccato (il browser aprirebbe il file).
// existing: i file (non le cartelle) già presenti, per chiedere se sostituirli. accept: i file
// accettati, gli altri finiscono nel messaggio rejected. upload carica e ricarica la vista;
// restituisce i messaggi d'errore dei file non riusciti.
export function UploadArea({
  enabled,
  folderLabel,
  existing,
  accept,
  inputAccept,
  rejected,
  replaceHint,
  upload,
  children,
}: {
  enabled: boolean;
  folderLabel: string;
  existing: string[];
  accept?: (name: string) => boolean;
  inputAccept?: string;
  rejected?: (names: string[]) => string;
  replaceHint: string;
  upload: (files: DroppedFile[], replace: boolean, progress: (status: string) => void) => Promise<string[]>;
  children: React.ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  // File scelti con nomi già presenti: in attesa di Sostituisci / Mantieni entrambi.
  const [pending, setPending] = useState<Pending | null>(null);
  // dragenter/dragleave scattano anche passando sui figli: contatori invece di booleani.
  const windowDepth = useRef(0);
  const areaDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [over, setOver] = useState(false);
  const busy = uploading || pending !== null;

  useEffect(() => {
    if (!enabled) return;
    const reset = () => {
      windowDepth.current = 0;
      areaDepth.current = 0;
      setDragging(false);
      setOver(false);
    };
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      windowDepth.current += 1;
      setDragging(true);
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      windowDepth.current -= 1;
      if (windowDepth.current <= 0) reset();
    };
    // Fuori dalla card: niente rilascio, così il browser non apre il file al posto dell'app.
    const block = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.type === "dragover" && e.dataTransfer) e.dataTransfer.dropEffect = "none";
      if (e.type === "drop") reset();
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, [enabled]);

  // I nomi si confrontano senza maiuscole: SharePoint non le distingue, su GitLab un clone Windows nemmeno.
  function choose(all: DroppedFile[]) {
    const files = accept ? all.filter((f) => accept(f.file.name)) : all;
    const skipped = all.filter((f) => !files.includes(f)).map((f) => f.path);
    setError(skipped.length && rejected ? rejected(skipped) : null);
    if (!files.length) return;
    const names = new Set(existing.map((n) => n.toLowerCase()));
    const clashes = files.filter((f) => names.has(f.path.toLowerCase())).map((f) => f.path);
    if (clashes.length) setPending({ files, existing: clashes });
    else send(files, false);
  }

  async function send(files: DroppedFile[], replace: boolean) {
    setPending(null);
    setUploading(true);
    const failed = await upload(files, replace, setStatus);
    setStatus(null);
    // Un avviso sui file scartati resta visibile se non ci sono altri errori.
    if (failed.length) setError(failed.join(" "));
    setUploading(false);
  }

  function drop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    windowDepth.current = 0;
    areaDepth.current = 0;
    setDragging(false);
    setOver(false);
    if (busy) return;
    droppedEntries(e.dataTransfer).then(choose, () => setError("Non sono riuscito a leggere i file trascinati."));
  }

  const area = enabled
    ? {
        onDragEnter: (e: React.DragEvent) => {
          if (!hasFiles(e)) return;
          areaDepth.current += 1;
          setOver(true);
        },
        onDragLeave: (e: React.DragEvent) => {
          if (!hasFiles(e)) return;
          areaDepth.current -= 1;
          if (areaDepth.current <= 0) setOver(false);
        },
        onDragOver: (e: React.DragEvent) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = busy ? "none" : "copy";
        },
        onDrop: drop,
      }
    : {};
  const ready = over && !busy;

  return (
    <UploadContext.Provider value={{ pick: () => input.current?.click(), busy, status, error }}>
      <div className="relative flex flex-col gap-4" {...area}>
        {children}
        {enabled && dragging && (
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute -inset-2 z-20 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed text-center backdrop-blur-[2px] transition-colors",
              ready ? "border-primary bg-primary/15" : "border-border bg-background/70",
            )}
          >
            <Upload className={cn("size-8", ready ? "text-primary" : "text-muted-foreground")} />
            <p className="font-medium">
              {busy ? "Attendi la fine del caricamento in corso" : over ? "Rilascia per caricare" : "Trascina qui per caricare"}
            </p>
            {!busy && <p className="text-sm text-muted-foreground">in «{folderLabel}»</p>}
          </div>
        )}
      </div>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={inputAccept}
        onChange={(e) => {
          const files = [...(e.currentTarget.files ?? [])];
          e.currentTarget.value = "";
          if (files.length) choose(files.map((file) => ({ file, path: file.name })));
        }}
      />
      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pending?.existing.length === 1
                ? `«${pending.existing[0]}» esiste già`
                : `${pending?.existing.length} file esistono già`}
            </DialogTitle>
          </DialogHeader>
          {pending && pending.existing.length > 1 && (
            <p className="text-sm">{pending.existing.map((n) => `«${n}»`).join(", ")}</p>
          )}
          <p className="text-sm text-muted-foreground">{replaceHint}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              Annulla
            </Button>
            <Button variant="outline" onClick={() => pending && send(pending.files, false)}>
              Mantieni entrambi
            </Button>
            <Button onClick={() => pending && send(pending.files, true)}>Sostituisci</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </UploadContext.Provider>
  );
}

// Barra della cartella aperta: Carica, Nuova cartella e lo stato del caricamento. Dentro UploadArea.
export function FolderToolbar({
  onNewFolder,
  newFolderHint,
  children,
}: {
  onNewFolder: (name: string) => Promise<DialogResult>;
  newFolderHint?: string;
  children?: React.ReactNode;
}) {
  const { pick, busy, status, error } = useUpload();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" disabled={busy} onClick={pick} title="Oppure trascina file e cartelle sulla tabella">
        <Upload /> Carica
      </Button>
      <NameDialog
        title="Nuova cartella"
        submitLabel="Crea"
        hint={newFolderHint}
        trigger={
          <>
            <FolderPlus /> Nuova cartella
          </>
        }
        onSubmit={onNewFolder}
      />
      {children}
      {status && <span className="text-sm text-muted-foreground">{status}</span>}
      {error && <span className="text-sm text-destructive">{error}</span>}
    </div>
  );
}

// --- Menu della riga: tasto destro e ⋯ con le stesse voci ---

export type MenuEntry = {
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
  destructive?: boolean;
  // Separatore prima della voce.
  separator?: boolean;
};

type MenuItemProps = { onClick: () => void; variant?: "default" | "destructive"; children: React.ReactNode };

const RowMenuContext = createContext<MenuEntry[] | null>(null);

function Entries({
  entries,
  Item,
  Separator,
}: {
  entries: MenuEntry[];
  Item: React.ComponentType<MenuItemProps>;
  Separator: React.ComponentType;
}) {
  return entries.map((entry) => (
    <Fragment key={entry.label}>
      {entry.separator && <Separator />}
      <Item variant={entry.destructive ? "destructive" : "default"} onClick={entry.onSelect}>
        {entry.icon} {entry.label}
      </Item>
    </Fragment>
  ));
}

// Riga di un file o di una cartella con il menu del tasto destro: prima openEntries (Apri, Scarica,
// Copia link…), poi le entries, che mostra anche il ⋯ della riga (RowMenuButton). I dialoghi delle
// voci stanno fuori dalla riga: il tasto destro dentro un dialogo non riapre il menu.
export function MenuRow({
  openEntries = [],
  entries,
  className,
  children,
}: {
  openEntries?: MenuEntry[];
  entries: MenuEntry[];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <RowMenuContext.Provider value={entries}>
      <ContextMenu>
        <ContextMenuTrigger render={<TableRow />} className={cn("data-popup-open:bg-muted", className)}>
          {children}
        </ContextMenuTrigger>
        <ContextMenuContent className="w-52">
          <Entries entries={openEntries} Item={ContextMenuItem} Separator={ContextMenuSeparator} />
          <Entries
            entries={entries.map((e, i) => (i === 0 && openEntries.length ? { ...e, separator: true } : e))}
            Item={ContextMenuItem}
            Separator={ContextMenuSeparator}
          />
        </ContextMenuContent>
      </ContextMenu>
    </RowMenuContext.Provider>
  );
}

export function RowMenuButton() {
  const entries = useContext(RowMenuContext);
  if (!entries) throw new Error("MenuRow mancante");
  if (!entries.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Altre azioni" title="Altre azioni" />}>
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <Entries entries={entries} Item={DropdownMenuItem} Separator={DropdownMenuSeparator} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// --- Selezione multipla: checkbox sulle righe, barra con le azioni di gruppo ---

export type SelectableItem = { id: string; name: string; folder: boolean };

const SelectionContext = createContext<{
  items: SelectableItem[];
  selected: SelectableItem[];
  isSelected: (id: string) => boolean;
  toggle: (id: string, checked: boolean, range: boolean) => void;
  setAll: (checked: boolean) => void;
  clear: () => void;
} | null>(null);

function useSelection() {
  const context = useContext(SelectionContext);
  if (!context) throw new Error("FileSelection mancante");
  return context;
}

// Va rimontato (key) quando cambia cartella o ricerca: la selezione non segue la navigazione.
export function FileSelection({ items, children }: { items: SelectableItem[]; children: React.ReactNode }) {
  const [ids, setIds] = useState<Set<string>>(new Set());
  const anchor = useRef<string | null>(null);
  // Dopo un ricaricamento restano selezionati solo gli elementi ancora presenti.
  const selected = items.filter((i) => ids.has(i.id));

  const toggle = (id: string, checked: boolean, range: boolean) => {
    const from = items.findIndex((i) => i.id === anchor.current);
    const to = items.findIndex((i) => i.id === id);
    // Maiuscolo+clic: stessa scelta su tutte le righe tra l'ultima cliccata e questa.
    const affected = range && from >= 0 ? items.slice(Math.min(from, to), Math.max(from, to) + 1).map((i) => i.id) : [id];
    setIds((current) => {
      const next = new Set(current);
      for (const a of affected) {
        if (checked) next.add(a);
        else next.delete(a);
      }
      return next;
    });
    anchor.current = id;
  };

  return (
    <SelectionContext.Provider
      value={{
        items,
        selected,
        isSelected: (id) => ids.has(id),
        toggle,
        setAll: (checked) => setIds(new Set(checked ? items.map((i) => i.id) : [])),
        clear: () => setIds(new Set()),
      }}
    >
      {children}
    </SelectionContext.Provider>
  );
}

export function SelectAllCheckbox() {
  const { items, selected, setAll } = useSelection();
  const all = items.length > 0 && selected.length === items.length;
  return (
    <Checkbox
      aria-label="Seleziona tutto"
      disabled={items.length === 0}
      checked={all}
      indeterminate={selected.length > 0 && !all}
      onCheckedChange={(checked) => setAll(checked)}
    />
  );
}

export function RowCheckbox({ id, name }: { id: string; name: string }) {
  const { isSelected, toggle } = useSelection();
  const shift = useRef(false);
  return (
    <Checkbox
      aria-label={`Seleziona «${name}»`}
      checked={isSelected(id)}
      onPointerDown={(e) => (shift.current = e.shiftKey)}
      onKeyDown={() => (shift.current = false)}
      onCheckedChange={(checked) => toggle(id, checked, shift.current)}
    />
  );
}

// Con almeno un elemento selezionato prende il posto della barra (children) sopra la tabella.
// deleteDescription: testo della conferma per gli elementi scelti.
export function SelectionBar({
  rootLabel,
  listFolders,
  onMove,
  onDelete,
  deleteDescription,
  children,
}: {
  rootLabel: string;
  listFolders: ListFolders;
  onMove: (items: SelectableItem[], target: string, force: boolean) => Promise<DialogResult>;
  onDelete: (items: SelectableItem[], force: boolean) => Promise<DialogResult>;
  deleteDescription: (items: SelectableItem[]) => string;
  children?: React.ReactNode;
}) {
  const { selected, clear } = useSelection();
  const [dialog, setDialog] = useState<"move" | "delete" | null>(null);
  const close = () => setDialog(null);
  if (selected.length === 0) return children;

  const label = selected.length === 1 ? `«${selected[0].name}»` : `${selected.length} elementi`;
  const done = (result: DialogResult) => {
    if (!result.error) clear();
    return result;
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" size="icon-sm" aria-label="Deseleziona" title="Deseleziona" onClick={clear}>
        <X />
      </Button>
      <span className="text-sm font-medium">
        {selected.length === 1 ? "1 elemento selezionato" : `${selected.length} elementi selezionati`}
      </span>
      <Button variant="outline" size="sm" onClick={() => setDialog("move")}>
        <MoveRight /> Sposta
      </Button>
      <Button variant="outline" size="sm" className="text-destructive" onClick={() => setDialog("delete")}>
        <Trash2 /> Elimina
      </Button>

      {dialog === "move" && (
        <MoveDialog
          title={`Sposta ${label}`}
          rootLabel={rootLabel}
          listFolders={listFolders}
          onMove={async (target, force) => done(await onMove(selected, target, force))}
          onClose={close}
        />
      )}
      <ConfirmDialog
        open={dialog === "delete"}
        onClose={close}
        title={`Eliminare ${label}?`}
        description={deleteDescription(selected)}
        onConfirm={async (force) => done(await onDelete(selected, force))}
      />
    </div>
  );
}

// --- Dialoghi ---

// Dialogo con un campo nome: aperto da un trigger o controllato dall'esterno.
export function NameDialog({
  title,
  submitLabel,
  defaultValue = "",
  hint,
  trigger,
  open,
  onOpenChange,
  onSubmit,
}: {
  title: string;
  submitLabel: string;
  defaultValue?: string;
  hint?: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSubmit: (name: string, force: boolean) => Promise<DialogResult>;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [pending, startTransition] = useTransition();
  const isOpen = open ?? ownOpen;
  const setOpen = (value: boolean) => {
    setError(null);
    setLocked(false);
    if (onOpenChange) onOpenChange(value);
    else setOwnOpen(value);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      {trigger && <DialogTrigger render={<Button variant="outline" size="sm" />}>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          action={(formData) =>
            startTransition(async () => {
              const result = await onSubmit(String(formData.get("name")), locked);
              setLocked(Boolean(result.locked));
              if (result.error) setError(result.error);
              else setOpen(false);
            })
          }
          className="flex flex-col gap-3"
        >
          <Input name="name" defaultValue={defaultValue} required maxLength={200} autoFocus aria-label="Nome" />
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="submit" variant={locked ? "destructive" : "default"} disabled={pending}>
              {pending ? "Attendi…" : locked ? "Procedi comunque" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  onConfirm: (force: boolean) => Promise<DialogResult>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setError(null);
        setLocked(false);
        if (!value) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{description}</p>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annulla
          </Button>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await onConfirm(locked);
                setLocked(Boolean(result.locked));
                if (result.error) setError(result.error);
                else onClose();
              })
            }
          >
            {pending ? "Attendi…" : locked ? "Elimina comunque" : "Elimina"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Sottocartelle di un percorso relativo alla radice ("" = la radice). Va passata stabile
// (useCallback): il dialogo la richiama quando cambia.
export type ListFolders = (path: string) => Promise<{ folders?: string[]; error?: string | null }>;

// Scelta della cartella di destinazione, navigando dentro la radice (rootLabel).
export function MoveDialog({
  title,
  rootLabel,
  listFolders,
  onMove,
  onClose,
}: {
  title: string;
  rootLabel: string;
  listFolders: ListFolders;
  onMove: (target: string, force: boolean) => Promise<DialogResult>;
  onClose: () => void;
}) {
  const [path, setPath] = useState<string[]>([]);
  const [folders, setFolders] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [pending, startTransition] = useTransition();

  // Spostare una cartella dentro se stessa lo rifiuta il server (messaggio d'errore).
  const open = useCallback(
    (next: string[]) =>
      startTransition(async () => {
        setError(null);
        setLocked(false);
        const result = await listFolders(next.join("/"));
        if (result.error) return setError(result.error);
        setPath(next);
        setFolders(result.folders ?? []);
      }),
    [listFolders],
  );

  useEffect(() => open([]), [open]);

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <nav aria-label="Destinazione" className="flex flex-wrap items-center gap-1 text-sm">
          <button type="button" className="font-medium hover:underline" onClick={() => open([])}>
            {rootLabel}
          </button>
          {path.map((name, i) => (
            <span key={i} className="flex items-center gap-1">
              <ChevronRight className="size-3.5 text-muted-foreground" />
              <button type="button" className="hover:underline" onClick={() => open(path.slice(0, i + 1))}>
                {name}
              </button>
            </span>
          ))}
        </nav>
        <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
          {folders?.map((name) => (
            <li key={name}>
              <button
                type="button"
                className="flex items-center gap-2 text-sm hover:underline disabled:opacity-50"
                disabled={pending}
                onClick={() => open([...path, name])}
              >
                <Folder className="size-4 text-muted-foreground" />
                {name}
              </button>
            </li>
          ))}
          {folders?.length === 0 && <li className="text-sm text-muted-foreground">Nessuna sottocartella.</li>}
        </ul>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annulla
          </Button>
          <Button
            variant={locked ? "destructive" : "default"}
            disabled={pending || folders === null}
            onClick={() =>
              startTransition(async () => {
                const result = await onMove(path.join("/"), locked);
                setLocked(Boolean(result.locked));
                if (result.error) setError(result.error);
                else onClose();
              })
            }
          >
            {locked ? "Sposta comunque" : "Sposta qui"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
