// Richieste pronte da incollare in Claude (Desktop o Code con il plugin asdp e il connettore
// dell'app) per fare un passo del percorso. Gli input precisi li conosce la skill.

type Step = { code: string; name: string; skill: string; feature: string | null; docPath: string | null; review?: boolean };
type PromptProject = {
  code: string;
  nature: string;
  teams: boolean;
  // Cartella dei file di supporto con le trascrizioni delle riunioni, se ne contiene (meetingsIn).
  meetings: string | null;
  intervention?: { code: string; name: string } | null;
};

// Progetto e, se c'è, intervento: le skill passano intervention a create_document.
const where = (project: Pick<PromptProject, "code" | "intervention">) =>
  project.intervention
    ? `Progetto ${project.code}, intervento ${project.intervention.code} «${project.intervention.name}»`
    : `Progetto ${project.code}`;

// Cartelle Teams (TEAMS_FOLDERS in src/lib/workspace.ts) con i file del cliente per i passi che li usano.
const TEAMS_INPUTS: Record<string, string[]> = {
  "T0.1a": ["Input cliente"],
  "T0.1": ["Verbali e trascrizioni"],
  "P1.3": ["Verbali e trascrizioni", "Input cliente"],
};

// Con una cartella Teams collegata: dove sono i file del cliente da leggere.
function teamsLine(project: { teams: boolean }, code: string) {
  const folders = TEAMS_INPUTS[code];
  if (!project.teams || !folders) return "";
  const names = folders.map((f) => `«${f}»`).join(" e ");
  return ` I file del cliente sono nella cartella Teams del progetto, in ${names}: elencali con list_project_files e leggi quelli utili con read_project_file.`;
}

// Passi che partono dalle riunioni: con trascrizioni nei file di supporto (importate da Fathom o
// caricate a mano), dove leggerle.
const MEETING_STEPS = ["T0.1", "P1.3"];

function meetingsLine(project: { meetings: string | null }, code: string) {
  if (!project.meetings || !MEETING_STEPS.includes(code)) return "";
  return ` Le trascrizioni delle riunioni sono nei file di supporto, in ${project.meetings}: elencale con list_documents e leggi quelle utili con read_document.`;
}

// Domande D[N] con la risposta spuntata: rilancia la skill in aggiornamento (Guida, domande-aperte).
export function answersPrompt(project: { code: string }, doc: { name: string; skill: string; docPath: string }) {
  return `Progetto ${project.code}. Ho risposto ad alcune domande D[N] di ${doc.name} (${doc.docPath}). Aggiorna il documento con la skill ${doc.skill} applicando le risposte, senza toccare le domande ancora aperte, e salvalo dal connettore ASDP Workspace.`;
}

// Chi approva ha chiesto modifiche: rilancia la skill partendo dal motivo.
export function changesPrompt(project: { code: string }, doc: { name: string; skill: string; docPath: string }, reason: string) {
  const why = reason.trim() ? ` Motivo: «${reason.trim()}».` : "";
  return `Progetto ${project.code}. Chi approva ha chiesto modifiche a ${doc.name} (${doc.docPath}).${why} Leggi il documento dal connettore ASDP Workspace, aggiornalo con la skill ${doc.skill} cambiando solo ciò che serve e salvalo sullo stesso file.`;
}

// Per chi approva: Claude prepara l'esito voce per voce, la decisione resta a chi approva.
export function reviewPrompt(
  project: { code: string },
  doc: { name: string; docPath: string },
  gate: { name: string | null; checklist: string[] },
) {
  const list = gate.checklist.map((item) => `\n- ${item}`).join("");
  return `Progetto ${project.code}. Devo approvare ${doc.name} (${doc.docPath})${gate.name ? `, gate «${gate.name}»` : ""}. Leggilo dal connettore ASDP Workspace e, senza modificarlo, dimmi per ogni voce della checklist se è soddisfatta e in quale punto del testo, poi elenca cosa chiederesti di cambiare.${list}`;
}

// Controllo di coerenza (skill asdp:coherence-review): in sola lettura, solo discordanze tra documenti.
// Con doc: quel documento contro quelli che cita; senza: tutto l'intervento.
export function coherencePrompt(project: Pick<PromptProject, "code" | "intervention">, doc?: { name: string; docPath: string }) {
  const scope = doc
    ? `controlla la coerenza di ${doc.name} (${doc.docPath}) con i documenti a monte che cita`
    : "controlla la coerenza tra i documenti dell'intervento";
  return `${where(project)}. Con la skill asdp:coherence-review ${scope}, leggendoli dal connettore ASDP Workspace. Segnala solo le discordanze tra due documenti, con le due citazioni a confronto e la skill da rilanciare, senza modificare nulla.`;
}

export function stepPrompt(project: PromptProject, step: Step) {
  const teams = `${teamsLine(project, step.code)}${meetingsLine(project, step.code)}`;
  if (step.review && step.docPath) {
    return `${where(project)}. ${step.name} (${step.docPath}) è un documento di prodotto: confrontalo con il codice attuale e con i documenti dell'intervento e, se serve, aggiornalo con la skill ${step.skill} dal connettore ASDP Workspace. Se non cambia nulla dimmelo: lo confermo nell'app.${teams}`;
  }
  if (step.docPath) {
    return `${where(project)}. Apri ${step.docPath} dal connettore ASDP Workspace, controlla cosa manca per portarlo a Completo e aggiornalo con la skill ${step.skill}.${teams}`;
  }
  const feature = step.feature ? ` della Feature ${step.feature}` : "";
  const intervention = project.intervention ? ` Passa intervention "${project.intervention.code}" a create_document.` : "";
  return `${where(project)} (${project.nature}). Usa la skill ${step.skill} per creare ${step.name}${feature}. Leggi dal connettore ASDP Workspace i documenti delle fasi precedenti che servono e salva il risultato nell'app.${intervention}${teams}`;
}
