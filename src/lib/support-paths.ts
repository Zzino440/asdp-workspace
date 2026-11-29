// Calcoli puri sui percorsi dei file di supporto (asdp/supporto/): spostamenti di file e cartelle,
// nomi «Mantieni entrambi», sottocartelle, file accettati nel caricamento. Li usano il service layer
// (src/lib/documents/), la scheda File e i test. Una cartella è un percorso che finisce con "/".

export type Move = { from: string; to: string };

// File di sistema che arrivano trascinando una cartella: si saltano senza avviso.
const SYSTEM_FILES = new Set([".ds_store", "thumbs.db", "desktop.ini"]);
export const isSystemFile = (name: string) => SYSTEM_FILES.has(name.toLowerCase());

// Nome di un file caricato come file di supporto: .md resta, .txt diventa .md, il resto null.
export function supportUploadName(name: string) {
  if (/\.md$/i.test(name)) return name;
  if (/\.txt$/i.test(name)) return name.replace(/\.txt$/i, ".md");
  return null;
}

// Mosse dei singoli file: una cartella porta con sé tutti i file sotto di lei. indexed: i file di
// supporto dell'indice. Errori: origine assente, cartella dentro se stessa o nessuna mossa vera
// (invalid_path), destinazione già occupata o ripetuta (exists).
export function expandMoves(
  moves: Move[],
  indexed: string[],
): { moves: Move[]; error?: undefined } | { error: "not_found" | "invalid_path" | "exists"; moves?: undefined } {
  const files = new Set(indexed);
  const result = new Map<string, string>();
  for (const { from, to } of moves) {
    if (from === to) continue;
    if (from.endsWith("/")) {
      if (!to.endsWith("/") || to.startsWith(from)) return { error: "invalid_path" };
      const inside = indexed.filter((p) => p.startsWith(from));
      if (!inside.length) return { error: "not_found" };
      for (const p of inside) if (!result.has(p)) result.set(p, `${to}${p.slice(from.length)}`);
    } else {
      if (to.endsWith("/")) return { error: "invalid_path" };
      if (!files.has(from)) return { error: "not_found" };
      if (!result.has(from)) result.set(from, to);
    }
  }
  if (!result.size) return { error: "invalid_path" };
  // Maiuscole e minuscole contano come lo stesso nome: in un clone su Windows sarebbero un file solo.
  const taken = new Set(indexed.filter((p) => !result.has(p)).map((p) => p.toLowerCase()));
  for (const to of result.values()) {
    if (taken.has(to.toLowerCase())) return { error: "exists" };
    taken.add(to.toLowerCase());
  }
  return { moves: [...result].map(([from, to]) => ({ from, to })) };
}

// Primo nome libero per «Mantieni entrambi»: "note.md" → "note (2).md", "note (3).md"…
// taken: percorsi già usati, in minuscolo.
export function keepBothName(path: string, taken: Set<string>) {
  const dot = path.lastIndexOf(".");
  const [stem, ext] = dot > path.lastIndexOf("/") ? [path.slice(0, dot), path.slice(dot)] : [path, ""];
  for (let n = 2; ; n++) {
    const candidate = `${stem} (${n})${ext}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
}

export type PlannedUpload = { action: "create" | "update"; path: string; content: string };

// Azioni del commit di un caricamento. existing: i file di supporto dell'indice. Nomi uguali dentro
// lo stesso caricamento prendono sempre un numero; con un file già presente: fail lo segnala,
// replace lo aggiorna (stesso percorso dell'indice), keep crea una copia con un numero.
export function planUploads(
  files: { path: string; content: string }[],
  existing: string[],
  onExisting: "fail" | "replace" | "keep",
): { plan: PlannedUpload[]; existing?: undefined } | { existing: string[]; plan?: undefined } {
  const indexed = new Map(existing.map((p) => [p.toLowerCase(), p]));
  const taken = new Set(indexed.keys());
  const plan: PlannedUpload[] = [];
  const clashes: string[] = [];
  const batch = new Set<string>();
  for (const file of files) {
    const lower = file.path.toLowerCase();
    const clash = !batch.has(lower) && indexed.has(lower);
    batch.add(lower);
    if (clash && onExisting === "fail") {
      clashes.push(indexed.get(lower)!);
      continue;
    }
    const upload: PlannedUpload =
      clash && onExisting === "replace"
        ? { action: "update", path: indexed.get(lower)!, content: file.content }
        : { action: "create", path: taken.has(lower) ? keepBothName(file.path, taken) : file.path, content: file.content };
    plan.push(upload);
    taken.add(upload.path.toLowerCase());
  }
  return clashes.length ? { existing: clashes } : { plan };
}

// Dove sta un percorso relativo rispetto a folder ("" = la radice): file diretto (il suo nome),
// dentro una sottocartella diretta (il nome della sottocartella) o fuori (null).
export function childOf(path: string, folder: string): { name: string; folder: boolean } | null {
  const prefix = folder ? `${folder.replace(/\/$/, "")}/` : "";
  if (!path.startsWith(prefix)) return null;
  const rest = path.slice(prefix.length);
  const slash = rest.indexOf("/");
  return slash < 0 ? { name: rest, folder: false } : { name: rest.slice(0, slash), folder: true };
}

// Sottocartelle dirette di folder tra i percorsi relativi dei file.
export function foldersOf(paths: string[], folder: string) {
  const names = new Set(paths.map((p) => childOf(p, folder)).filter((c) => c?.folder).map((c) => c!.name));
  return [...names].sort((a, b) => a.localeCompare(b, "it", { numeric: true, sensitivity: "base" }));
}
