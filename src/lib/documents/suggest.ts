import "server-only";
import { google } from "@ai-sdk/google";
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateText, Output } from "ai";
import { aiEnabled } from "@/lib/ai";
import { suggestionPrompt, suggestionSchema, toSuggestion } from "@/lib/answer-suggestion";
import { DocumentError, readDocument } from "@/lib/documents";
import { optionsOf, questionsOf } from "@/lib/questions";

// Modello di prova (Gemini free tier, solo dati di prova finché non c'è la DPIA): con AI SDK il
// provider si cambia qui. Flash-lite: il 2026-11-30 gemini-flash-latest dava 503 (troppa domanda)
// sul free tier e gemini-3.8-flash non rispondeva.
const MODEL = google("gemini-3.5-flash-lite");

export class AiError extends Error {
  constructor(readonly code: "disabled" | "no_suggestion") {
    super(code);
  }
}

// Propone la risposta alla domanda `questionId` leggendo il documento con il client dell'utente
// (RLS). Non scrive nulla: la conferma passa da answerQuestion.
export async function suggestAnswer(
  supabase: SupabaseClient,
  input: { projectId: string; path: string; questionId: string; notes?: string },
) {
  if (!(await aiEnabled(supabase))) throw new AiError("disabled");
  const doc = await readDocument(supabase, input.projectId, input.path);
  if (!doc?.body) throw new DocumentError("not_found");
  const question = questionsOf(doc.body).find((q) => q.id === input.questionId);
  const options = optionsOf(doc.body, input.questionId);
  if (!question || options.length === 0) throw new DocumentError("not_found");

  const { output } = await generateText({
    model: MODEL,
    // Senza risposta entro 30 s il dialog mostra l'errore invece di restare in attesa.
    abortSignal: AbortSignal.timeout(30_000),
    output: Output.object({ schema: suggestionSchema }),
    prompt: suggestionPrompt({ body: doc.body, id: question.id, title: question.title, options, notes: input.notes }),
  });
  const suggestion = toSuggestion(output, options);
  if (!suggestion) throw new AiError("no_suggestion");
  return suggestion;
}
