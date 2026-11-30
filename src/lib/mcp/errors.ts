import "server-only";
import type { FilesErrorCode } from "@/lib/project-files";

export const FILE_ERRORS: Record<FilesErrorCode, string> = {
  not_linked:
    "Il progetto non ha una cartella Teams collegata (o non con questa etichetta). Si collega dalla scheda File del " +
    "progetto nell'app.",
  no_account: "L'utente non ha collegato l'account Microsoft: lo collega dalla scheda File del progetto nell'app.",
  reconnect:
    "Il collegamento a Microsoft è scaduto: l'utente deve ricollegare l'account dalla scheda File del progetto nell'app.",
  not_found: "File o cartella non trovato nella cartella del progetto. Usa list_project_files per i percorsi.",
  forbidden: "L'utente non ha i permessi su Teams per questa operazione.",
  exists: "Esiste già un elemento con questo nome.",
  locked:
    "Il file è aperto in modifica in Word/Excel/PowerPoint (anche nel browser) o è stato chiuso da pochi minuti: " +
    "finché resta bloccato SharePoint rifiuta ogni scrittura, anche con get_project_file_link/" +
    "create_project_upload_link. Niente è stato salvato: chiedi all'utente di chiudere il file e poi riprova. Solo " +
    "per move_project_file e delete_project_file, e solo se l'utente conferma esplicitamente di procedere " +
    "(chi ha il file aperto può perdere le modifiche non salvate), ripeti la chiamata con force: true.",
  invalid_path:
    'Percorso non valido: relativo alla cartella collegata, senza ".." e con un nome senza " * : < > ? \\ | né ' +
    "punto finale.",
  unreadable:
    "Formato non supportato: si leggono testo, PDF, Word, PowerPoint ed Excel; si caricano solo file di testo (Word, Excel e PowerPoint si creano con create_office_file).",
  too_large:
    "File troppo grande (Word e PowerPoint fino a 50 MB, altri formati in lettura fino a 10 MB, creazione e " +
    "caricamento di testo fino a 4 MB).",
  conflict: "Il file è cambiato dopo l'ultima lettura: rileggilo con read_project_file e riapplica le modifiche.",
  invalid_op: "Operazione non valida:",
  unavailable: "Microsoft non risponde: riprova tra poco.",
};

export const SAVE_ERRORS = {
  not_found: "Documento non trovato o non accessibile. Usa list_documents.",
  forbidden: "L'utente non ha il permesso di modificare questo tipo di documento.",
  conflict:
    "Il documento è cambiato dopo l'ultima lettura (o last_commit_id non è valido). Rileggilo con " +
    "read_document, riapplica le modifiche al testo aggiornato e riprova.",
  approval_fields:
    "Lo stato Approvato e i campi approvato_da, approvato_il, versione_approvata, evidenza_approvazione " +
    "non si cambiano dal connettore, nemmeno da chi approva: lasciali come sono. Per approvare o revocare " +
    "l'utente usa i pulsanti Approva e Revoca nell'app; per mandarlo in approvazione porta lo stato a Completo.",
  exists: "Il file esiste già. Leggilo con read_document e salvalo con update_document.",
  invalid_path:
    "Percorso non valido: deve stare nella cartella documenti del progetto (docs_root in get_project) e finire " +
    "in .md o .csv.",
  unknown_type:
    "Tipo di documento non riconosciuto. Usa il nome file e il frontespizio del template della skill " +
    "(template_origine), o la cartella del tipo indicata da get_project.",
  // Solo del flusso di approvazione, che oggi non ha tool MCP.
  invalid_state: "Lo stato del documento non permette questo passo.",
  incomplete: "Checklist o campi obbligatori incompleti.",
  invalid_front_matter:
    "Il frontespizio YAML (tra le due righe \"---\") non è valido. Correggilo (chiavi duplicate, rientri, " +
    "virgolette) e riprova; niente è stato salvato.",
  missing_front_matter:
    "Il content non ha il frontespizio (le righe \"---\" in testa) che il documento aveva: forse è troncato. " +
    "Rileggi il documento con read_document e ripassa il file intero; niente è stato salvato.",
  not_supported:
    "Si possono spostare o eliminare solo i file di supporto (cartella supporto/ dentro docs_root); i documenti " +
    "ASDP restano dove li prevede la Guida.",
  intervention_closed:
    "L'intervento indicato è chiuso: non vi si creano documenti. Chiedi all'utente se va riaperto (Percorso " +
    "nell'app, «Riapri intervento») o se il documento è di un altro intervento aperto.",
  too_large: "Troppi file o troppo testo in una chiamata: massimo 50 file e 4 MB. Dividi il caricamento in più chiamate.",
  intervention_required:
    "Indica l'intervento del documento con il parametro intervention (es. I02): il progetto ha più interventi " +
    "aperti, o quello indicato non esiste. Se non è chiaro a quale si riferisce la richiesta, chiedilo all'utente.",
};
