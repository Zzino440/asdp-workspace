"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import {
  createFolder,
  createUploadSession,
  deleteItem,
  getItem,
  graphClient,
  INVALID_PATH,
  itemInFolder,
  listChildren,
  listVersions,
  MicrosoftError,
  type FileVersion,
  moveItem,
  renameItem,
} from "@/lib/microsoft";
import { createClient } from "@/lib/supabase/server";
import { createProjectChannel } from "@/lib/workspace";

const linkSchema = z.object({
  drive: z.string().min(1),
  item: z.string().min(1),
  path: z.string(),
  label: z.string().trim().min(1).max(60),
});

// Collega al progetto la cartella scelta (PM o admin, via RLS). Id e link li rilegge Graph con
// l'account dell'utente: si collega solo una cartella che lui vede davvero.
export async function linkFolder(projectId: string, formData: FormData) {
  const parsed = linkSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`/progetti/${projectId}/file/collega?errore=${encodeURIComponent("Scrivi un nome per la cartella.")}`);
  const { drive, item, path, label } = parsed.data;

  const supabase = await createClient();
  const graph = await graphClient(supabase);
  if (!graph) redirect(`/progetti/${projectId}/file/collega`);
  const folder = await getItem(graph, drive, item, path);

  const { data, error } = await supabase
    .from("project_file_locations")
    .insert({
      project_id: projectId,
      label,
      drive_id: folder.parentReference.driveId,
      item_id: folder.id,
      web_url: folder.webUrl,
    })
    .select("id")
    .single();
  if (error) {
    const message = error.code === "23505" ? "Questa cartella è già collegata." : "Solo il PM può collegare cartelle.";
    redirect(`/progetti/${projectId}/file/collega?errore=${encodeURIComponent(message)}`);
  }
  redirect(`/progetti/${projectId}/file?file=${data.id}`);
}

// Crea (o riusa) il canale del progetto nel Team scelto, con le cartelle base, e lo collega;
// poi Impostazioni › Team propone i membri del Team come team del progetto.
export async function createTeamsChannel(projectId: string, teamId: string) {
  const supabase = await createClient();
  const graph = await graphClient(supabase);
  if (!graph) redirect(`/progetti/${projectId}/file/collega`);
  try {
    await createProjectChannel(supabase, graph, projectId, teamId);
  } catch (e) {
    console.error("Creazione del canale Teams non riuscita", e);
    const message =
      e instanceof MicrosoftError
        ? e.isForbidden
          ? "Non puoi creare canali in questo Team: chiedi a un proprietario del Team."
          : e.status === 400 || e.status === 409
            ? "Teams non accetta questo nome di canale: probabilmente esiste un canale eliminato con lo stesso nome. Ripristinalo da Teams (Canali → Eliminato → Ripristina) e premi di nuovo «Crea il canale del progetto»: verrà riusato. Il nome si libera da solo circa 30 giorni dopo l'eliminazione."
            : `Microsoft non risponde (errore ${e.status}): riprova tra poco.`
        : e instanceof Error
          ? e.message
          : "Canale non creato.";
    redirect(`/progetti/${projectId}/file/collega?team=${teamId}&errore=${encodeURIComponent(message)}`);
  }
  redirect(`/progetti/${projectId}/impostazioni?membri=${teamId}#team`);
}

// Scollega una cartella dal progetto: su Teams non cambia niente.
export async function unlinkFolder(projectId: string, locationId: string): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_file_locations")
    .delete()
    .eq("id", locationId)
    .eq("project_id", projectId)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("Cartella non scollegata", error);
    return { error: "Cartella non scollegata: serve essere admin o PM del progetto." };
  }
  refresh();
  return { error: null };
}

// Scollega l'account Microsoft: l'app cancella il refresh token dell'utente (RLS: solo la propria
// riga). Non lo revoca su Microsoft; il consenso si toglie da myapps.microsoft.com o lo toglie l'IT.
export async function disconnectMicrosoft() {
  const supabase = await createClient();
  await supabase.from("microsoft_accounts").delete().not("user_id", "is", null);
  refresh();
}

// --- Gestione dei file (7b) ---
// Si agisce come l'utente: SharePoint decide se può scrivere. L'app limita solo il dove: la
// cartella deve essere collegata a un progetto di cui l'utente è membro (RLS) e ogni elemento
// deve stare dentro quella cartella.

// locked: il file è bloccato da Office (423); l'azione si può ripetere con force dopo una conferma.
export type FileResult = { error?: string; uploadUrl?: string; folders?: string[]; locked?: true };

// Nomi validi per SharePoint: niente " * : < > ? / \ |, né spazi o punto in fondo.
const nameSchema = z
  .string()
  .trim()
  .min(1, "Scrivi un nome.")
  .max(200, "Nome troppo lungo.")
  .refine(
    (n) => !/["*:<>?/\\|]/.test(n) && !n.endsWith("."),
    'Il nome non può contenere " * : < > ? / \\ | né finire con un punto.',
  );

async function location(projectId: string, locationId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("project_file_locations")
    .select("drive_id, item_id")
    .eq("id", locationId)
    .eq("project_id", projectId)
    .maybeSingle();
  const graph = data && (await graphClient(supabase));
  if (!data || !graph) throw new MicrosoftError(401, "Account Microsoft non collegato", true);
  return { graph, drive: data.drive_id, root: data.item_id };
}

const LOCKED =
  "Il file risulta aperto in Word, Excel o PowerPoint (anche nel browser, o chiuso da pochi minuti). " +
  "Chiudilo e riprova, oppure procedi comunque: chi lo ha aperto può perdere le modifiche non salvate.";

// forceable: azioni che si possono ripetere con force (rinomina, sposta, elimina).
function failure(e: unknown, forceable = false): FileResult {
  if (!(e instanceof MicrosoftError)) throw e;
  if (e.reconnect) return { error: "Il collegamento a Microsoft è scaduto: ricarica la pagina e ricollega l'account." };
  if (e.message === INVALID_PATH) return { error: "Percorso non valido: niente «.» o «..» tra le cartelle." };
  if (e.status === 409) return { error: "Esiste già un elemento con questo nome." };
  if (e.status === 423 && forceable) return { error: LOCKED, locked: true };
  if (e.status === 423) return { error: "Il file è aperto in modifica in Office: chiudilo e riprova." };
  if (e.isForbidden) return { error: "Non hai i permessi per questa operazione su Teams." };
  return { error: "Microsoft non risponde: riprova tra poco." };
}

// Esegue un'operazione di Graph; ricarica la card se va a buon fine.
async function run(operation: () => Promise<unknown>, forceable = false): Promise<FileResult> {
  try {
    await operation();
  } catch (e) {
    return failure(e, forceable);
  }
  refresh();
  return {};
}

export async function newFolder(projectId: string, locationId: string, folder: string, name: string) {
  const parsed = nameSchema.safeParse(name);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return run(async () => {
    const { graph, drive, root } = await location(projectId, locationId);
    const parent = await getItem(graph, drive, root, folder);
    await createFolder(graph, drive, parent.id, parsed.data);
  });
}

// force: scavalca il blocco di Office, dopo la conferma dell'utente (risposta con locked).
export async function renameFile(projectId: string, locationId: string, itemId: string, name: string, force = false) {
  const parsed = nameSchema.safeParse(name);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return run(async () => {
    const { graph, drive, root } = await location(projectId, locationId);
    await itemInFolder(graph, drive, root, itemId);
    await renameItem(graph, drive, itemId, parsed.data, force === true);
  }, true);
}

// target: percorso della cartella di destinazione relativo a quella collegata ("" = la cartella stessa).
export async function moveFile(projectId: string, locationId: string, itemId: string, target: string, force = false) {
  return run(async () => {
    const { graph, drive, root } = await location(projectId, locationId);
    const [, destination] = await Promise.all([
      itemInFolder(graph, drive, root, itemId),
      getItem(graph, drive, root, target),
    ]);
    if (!destination.folder) throw new MicrosoftError(404, "La destinazione non è una cartella");
    await moveItem(graph, drive, itemId, destination.id, undefined, force === true);
  }, true);
}

export async function deleteFile(projectId: string, locationId: string, itemId: string, force = false) {
  return run(async () => {
    const { graph, drive, root } = await location(projectId, locationId);
    await itemInFolder(graph, drive, root, itemId);
    await deleteItem(graph, drive, itemId, force === true);
  }, true);
}

// --- Azioni di gruppo sugli elementi selezionati ---

const idsSchema = z.array(z.string().min(1)).min(1).max(100);

// Esegue l'operazione su ogni elemento, 4 alla volta (Graph limita le richieste a raffica), e va
// avanti anche se qualcuno fallisce; alla fine ricarica la card e riporta quanti non sono riusciti.
async function runEach(
  projectId: string,
  locationId: string,
  itemIds: string[],
  operation: (ctx: Awaited<ReturnType<typeof location>>, itemId: string) => Promise<unknown>,
): Promise<FileResult> {
  const ids = idsSchema.safeParse(itemIds);
  if (!ids.success) return { error: "Seleziona da 1 a 100 elementi." };
  let ctx: Awaited<ReturnType<typeof location>>;
  try {
    ctx = await location(projectId, locationId);
  } catch (e) {
    return failure(e);
  }

  const queue = [...ids.data];
  const errors: string[] = [];
  let locked = 0;
  const worker = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      try {
        await operation(ctx, id);
      } catch (e) {
        const result = failure(e, true);
        if (result.locked) locked++;
        errors.push(result.error ?? "errore");
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  refresh();

  if (!errors.length) return {};
  // Con file bloccati da Office si può ripetere con force: gli elementi già fatti non cambiano.
  if (locked) {
    return { error: `${locked} di ${ids.data.length} elementi sono aperti in Office. ${LOCKED}`, locked: true };
  }
  if (errors.length === ids.data.length) return { error: errors[0] };
  return { error: `${errors.length} di ${ids.data.length} elementi non riusciti: ${errors[0]}` };
}

export async function moveFiles(projectId: string, locationId: string, itemIds: string[], target: string, force = false) {
  let destination: Promise<{ id: string; folder?: unknown }> | undefined;
  return runEach(projectId, locationId, itemIds, async ({ graph, drive, root }, itemId) => {
    destination ??= getItem(graph, drive, root, target);
    const [, folder] = await Promise.all([itemInFolder(graph, drive, root, itemId), destination]);
    if (!folder.folder) throw new MicrosoftError(404, "La destinazione non è una cartella");
    await moveItem(graph, drive, itemId, folder.id, undefined, force === true);
  });
}

export async function deleteFiles(projectId: string, locationId: string, itemIds: string[], force = false) {
  return runEach(projectId, locationId, itemIds, async ({ graph, drive, root }, itemId) => {
    try {
      await itemInFolder(graph, drive, root, itemId);
      await deleteItem(graph, drive, itemId, force === true);
    } catch (e) {
      // Già eliminato insieme alla cartella che lo conteneva (selezione dai risultati di ricerca).
      if (e instanceof MicrosoftError && e.status === 404) return;
      throw e;
    }
  });
}

// Prepara il caricamento: il browser poi manda il file direttamente a SharePoint (uploadUrl).
// Con replace un file con lo stesso nome riceve una nuova versione invece di una copia rinominata.
export async function startUpload(
  projectId: string,
  locationId: string,
  folder: string,
  fileName: string,
  replace = false,
) {
  const parsed = nameSchema.safeParse(fileName);
  if (!parsed.success) return { error: `«${fileName}»: ${parsed.error.issues[0].message}` };
  try {
    const { graph, drive, root } = await location(projectId, locationId);
    const parent = await getItem(graph, drive, root, folder);
    return { uploadUrl: await createUploadSession(graph, drive, parent.id, parsed.data, replace ? "replace" : "rename") };
  } catch (e) {
    return failure(e);
  }
}

// Nuova versione di un file esistente: nome e link restano, SharePoint tiene le versioni precedenti.
export async function startNewVersion(projectId: string, locationId: string, itemId: string): Promise<FileResult> {
  try {
    const { graph, drive, root } = await location(projectId, locationId);
    const item = await itemInFolder(graph, drive, root, itemId);
    if (item.folder || !item.parentReference.id) return { error: "Si può caricare una nuova versione solo di un file." };
    return { uploadUrl: await createUploadSession(graph, drive, item.parentReference.id, item.name, "replace") };
  } catch (e) {
    return failure(e);
  }
}

// Cronologia delle versioni di un file della cartella collegata, come su SharePoint.
export async function fileVersions(
  projectId: string,
  locationId: string,
  itemId: string,
): Promise<{ error?: string; versions?: FileVersion[] }> {
  try {
    const { graph, drive, root } = await location(projectId, locationId);
    await itemInFolder(graph, drive, root, itemId);
    return { versions: await listVersions(graph, drive, itemId) };
  } catch (e) {
    return failure(e);
  }
}

// Sottocartelle di una cartella, per scegliere dove spostare.
export async function listFolders(projectId: string, locationId: string, folder: string): Promise<FileResult> {
  try {
    const { graph, drive, root } = await location(projectId, locationId);
    const children = await listChildren(graph, drive, root, folder);
    return { folders: children.filter((c) => c.folder).map((c) => c.name) };
  } catch (e) {
    return failure(e);
  }
}

// Dopo un caricamento (fatto dal browser) la card si ricarica.
export async function refreshFiles() {
  refresh();
}
