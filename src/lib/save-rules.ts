import { changesApproval, clearedApproval, withdrawsApproval } from "./approval-fields";
import { APPROVAL_STEP_FROM, type ApprovalStep } from "./document-status";
import { type FieldValue, setFrontMatterFields, splitFrontMatter } from "./front-matter";
import type { Gate } from "./gates";
import { type NotificationKind, workflowKind } from "./notifications";

// Regole pure del salvataggio e del flusso di approvazione, usate da saveDocument e changeApproval
// (src/lib/documents/index.ts), che aggiungono permessi letti dal DB, GitLab e indice. Un errore
// torna come codice: il service layer lo trasforma in DocumentError.

export type SaveRuleError = "invalid_front_matter" | "missing_front_matter" | "approval_fields" | "invalid_state" | "incomplete";

export const withFrontMatter = (content: string, source: string, changes: Record<string, FieldValue>) =>
  content.replace(source, () => setFrontMatterFields(source, changes));

// Testo da salvare, nota per il messaggio di commit e tipo di notifica di un salvataggio.
// previous: il file alla versione da cui parte l'utente; kind: dato solo dalle azioni del flusso.
export function planSave(input: {
  path: string;
  previous: string;
  content: string;
  level: "edit" | "approve";
  kind?: NotificationKind;
}): { error: SaveRuleError } | { content: string; note: string; kind: NotificationKind | undefined } {
  let content = input.content;
  let note = "";
  let kind = input.kind;
  if (!input.path.endsWith(".md")) return { content, note, kind };

  const before = splitFrontMatter(input.previous);
  const after = splitFrontMatter(input.content);
  if (after.frontMatterError) return { error: "invalid_front_matter" };
  // Un testo troncato o riscritto senza le righe "---" toglierebbe stato e dati del documento.
  if (before.frontMatterSource !== null && after.frontMatterSource === null) return { error: "missing_front_matter" };
  const bodyChanged = before.body !== after.body;
  // Approvazione e revoca passano solo da changeApproval (gate, checklist, evidenza del PO),
  // anche per chi approva: un salvataggio normale (editor dell'app, update_document dell'MCP)
  // non cambia lo stato Approvato né i dati di approvazione, tranne il ritiro qui sotto.
  if (!input.kind && changesApproval(before.frontMatter, after.frontMatter, bodyChanged)) {
    return { error: "approval_fields" };
  }
  if (input.kind === undefined) {
    kind = workflowKind(before.frontMatter.stato, after.frontMatter.stato);
    // Da Completo a In corso è «Richiedi modifiche» solo se lo fa chi approva; chi ci lavora lo
    // sta solo riprendendo in mano.
    if (kind === "request_changes" && input.level !== "approve") kind = undefined;
  }
  // Ritiro dell'approvazione da una skill (Approvato → In corso o Completo con il testo cambiato):
  // il server svuota i dati di approvazione che la skill avesse lasciato. Con Completo il
  // documento va subito in approvazione (workflowKind lo notifica a chi approva).
  if (!input.kind && after.frontMatterSource !== null && withdrawsApproval(before.frontMatter, after.frontMatter, bodyChanged)) {
    const stato = after.frontMatter.stato === "Completo" ? "Completo" : "In corso";
    content = withFrontMatter(input.content, after.frontMatterSource, clearedApproval(after.frontMatter, stato));
    note = `\n\nApprovazione annullata: il testo è cambiato, il documento torna ${stato}.`;
  }
  // GUIDA-FRONT: cambiare il testo di un documento Approvato ne annulla l'approvazione.
  if (
    before.frontMatter.stato === "Approvato" &&
    after.frontMatter.stato === "Approvato" &&
    after.frontMatterSource !== null &&
    bodyChanged
  ) {
    content = withFrontMatter(input.content, after.frontMatterSource, clearedApproval(after.frontMatter));
    note = "\n\nApprovazione annullata: il testo è cambiato, il documento torna In corso.";
  }
  return { content, note, kind };
}

// Testo e messaggio di commit di un passo del flusso di approvazione, a partire dal file letto.
// approver: nome e ruoli di chi approva, già pronti (es. "Paola Rossi (PM)").
export function planApproval(input: {
  step: ApprovalStep;
  previous: string;
  fileName: string;
  gate: Gate;
  checked?: string[];
  evidence?: string;
  reason?: string;
  today: string;
  approver: string;
  lastCommitId: string;
}): { error: SaveRuleError } | { content: string; message: string } {
  const { frontMatter, frontMatterSource } = splitFrontMatter(input.previous);
  if (frontMatterSource === null || !APPROVAL_STEP_FROM[input.step].includes(String(frontMatter.stato))) {
    return { error: "invalid_state" };
  }
  const { gate, fileName, today } = input;
  const reason = input.reason?.trim();
  const evidence = input.evidence?.trim();
  let changes: Record<string, FieldValue>;
  let message: string;

  if (input.step === "complete") {
    changes = { stato: "Completo", ...("completato_il" in frontMatter && { completato_il: today }) };
    message = `Segna come completo ${fileName}`;
  } else if (input.step === "approve") {
    const checked = input.checked ?? [];
    if (!gate.checklist.every((item) => checked.includes(item)) || (gate.externalEvidence && !evidence)) {
      return { error: "incomplete" };
    }
    changes = {
      stato: "Approvato",
      approvato_da: input.approver,
      approvato_il: today,
      versione_approvata: (frontMatter.versione as FieldValue) ?? null,
      ...(gate.name && { gate: gate.name }),
      evidenza_approvazione: evidence || `commit ${input.lastCommitId.slice(0, 8)}`,
    };
    message = [
      `Approva ${fileName}${gate.name ? ` (${gate.name})` : ""}`,
      ...(gate.checklist.length > 0 ? ["", ...gate.checklist.map((item) => `- [x] ${item}`)] : []),
      ...(evidence ? ["", `Evidenza: ${evidence}`] : []),
    ].join("\n");
  } else {
    if (!reason) return { error: "incomplete" };
    changes = input.step === "revoke" ? clearedApproval(frontMatter) : { stato: "In corso" };
    message = `${input.step === "revoke" ? "Revoca l'approvazione di" : "Richiede modifiche a"} ${fileName}\n\n${reason}`;
  }
  return { content: withFrontMatter(input.previous, frontMatterSource, changes), message };
}
