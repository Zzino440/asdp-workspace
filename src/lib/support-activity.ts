import type { FileActivity } from "@/lib/microsoft";

// Riga di document_events di un file di supporto.
export type SupportEvent = {
  id: number;
  path: string;
  commit_id: string;
  action: string | null;
  previous_path: string | null;
  author_id: string | null;
  author_name: string;
  via: string;
  created_at: string;
};

const HOUR = 60 * 60 * 1000;

const split = (relative: string) => {
  const i = relative.lastIndexOf("/");
  return { folder: i < 0 ? "" : relative.slice(0, i), name: relative.slice(i + 1) };
};

// Cartella comune a più cartelle ("" = supporto/).
function commonFolder(folders: string[]) {
  let common = folders[0].split("/").filter(Boolean);
  for (const folder of folders.slice(1)) {
    const parts = folder.split("/");
    let i = 0;
    while (i < common.length && common[i] === parts[i]) i++;
    common = common.slice(0, i);
  }
  return common.join("/");
}

// Attività dei file di supporto nella forma della vista Attività di Teams. events: dal più recente;
// root: "<docs_root>supporto/"; href: pagina del file, undefined se il file non c'è più.
// I file dello stesso commit con la stessa azione (una cartella spostata o eliminata, un
// caricamento) sono una voce sola; i salvataggi ripetuti dello stesso file entro un'ora anche.
export function supportActivity(
  events: SupportEvent[],
  options: { root: string; userId?: string; since: number; href: (path: string) => string | undefined },
): FileActivity[] {
  const { root, userId, since, href } = options;
  const groups = new Map<string, SupportEvent[]>();
  for (const e of events) {
    if (!e.path.startsWith(root) || Date.parse(e.created_at) < since) continue;
    const key = `${e.commit_id}|${e.action}`;
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }

  const last = new Map<string, number>();
  return [...groups.values()]
    .map((group): FileActivity => {
      const [first] = group;
      const action = first.action === "create" || first.action === "move" || first.action === "delete" ? first.action : "edit";
      const files = group.map((e) => split(e.path.slice(root.length)));
      // Origine: solo se la conosciamo per tutti i file ed è dentro supporto/.
      const origins = group.every((e) => e.previous_path?.startsWith(root))
        ? group.map((e) => split(e.previous_path!.slice(root.length)))
        : null;
      const common = {
        id: String(first.id),
        at: first.created_at,
        actor: first.author_name,
        mine: Boolean(userId) && first.author_id === userId,
        isFolder: false,
        withClaude: first.via === "mcp" || undefined,
      };
      if (group.length > 1) {
        return {
          ...common,
          action,
          name: `${group.length} file`,
          count: group.length,
          folder: commonFolder(files.map((f) => f.folder)),
          from: action === "move" && origins ? commonFolder(origins.map((o) => o.folder)) : undefined,
        };
      }
      const [file] = files;
      const origin = action === "move" ? origins?.[0] : undefined;
      const renamed = origin?.folder === file.folder;
      return {
        ...common,
        action: renamed ? "rename" : action,
        name: file.name,
        folder: file.folder,
        webUrl: href(first.path),
        oldName: renamed ? origin!.name : undefined,
        from: origin && !renamed ? origin.folder : undefined,
      };
    })
    .filter((a) => {
      const key = `${a.action}|${a.actor}|${a.folder}/${a.name}`;
      const time = Date.parse(a.at);
      const previous = last.get(key);
      if (previous !== undefined && previous - time < HOUR) return false;
      last.set(key, time);
      return true;
    });
}
