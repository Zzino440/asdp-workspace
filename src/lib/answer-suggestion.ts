import { z } from "zod";
import { isOtherOption } from "@/lib/questions";

// Proposta di risposta a una D[N] fatta dall'AI (src/lib/documents/suggest.ts). L'AI sceglie solo
// tra le opzioni del documento; l'utente conferma nel dialog e il salvataggio è quello di sempre.

export const suggestionSchema = z.object({
  option: z.number().int().describe("Numero dell'opzione scelta, come nell'elenco (da 1)."),
  other: z.string().describe("Solo per l'opzione «Altro»: il testo della risposta. Altrimenti vuoto."),
  reason: z.string().describe("Perché questa opzione, in una o due frasi in italiano, citando il documento."),
});

export type Suggestion = { option: number; other?: string; reason: string };

export function suggestionPrompt(input: { body: string; id: string; title: string; options: string[]; notes?: string }) {
  const options = input.options.map((o, i) => `${i + 1}. ${o}`).join("\n");
  return [
    `Sei l'assistente di un progetto software che segue il framework ASDP. Nel documento qui sotto c'è la domanda ${input.id} · ${input.title}.`,
    `Proponi la risposta scegliendo una sola delle opzioni elencate, in base al contenuto del documento${input.notes ? " e alle indicazioni dell'utente" : ""}.`,
    `Se nessuna opzione regge e il documento non basta per decidere, scegli «Da decidere più avanti» (nei documenti vecchi «Da decidere in fase di analisi») se c'è, altrimenti «Altro» con una risposta breve.`,
    "",
    `Opzioni:\n${options}`,
    input.notes ? `\nIndicazioni dell'utente:\n${input.notes}` : "",
    "",
    `Documento:\n${input.body}`,
  ].join("\n");
}

// Dalla risposta del modello alla scelta del dialog (indice da 0); null se non è un'opzione valida.
export function toSuggestion(output: z.infer<typeof suggestionSchema>, options: string[]): Suggestion | null {
  const index = output.option - 1;
  const chosen = options[index];
  if (chosen === undefined) return null;
  const other = output.other.trim();
  if (isOtherOption(chosen) && !other) return null;
  return { option: index, ...(isOtherOption(chosen) ? { other } : {}), reason: output.reason.trim() };
}
