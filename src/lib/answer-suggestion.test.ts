import { describe, expect, it } from "vitest";
import { suggestionPrompt, toSuggestion } from "./answer-suggestion";

const options = ["SSO aziendale", "Email e password", "Altro: ___"];

describe("toSuggestion", () => {
  it("converte il numero dell'opzione in indice", () => {
    expect(toSuggestion({ option: 2, other: "", reason: " Lo dice §3. " }, options)).toEqual({
      option: 1,
      reason: "Lo dice §3.",
    });
  });
  it("tiene il testo solo per Altro", () => {
    expect(toSuggestion({ option: 1, other: "ignorato", reason: "r" }, options)).toEqual({ option: 0, reason: "r" });
    expect(toSuggestion({ option: 3, other: " Magic link ", reason: "r" }, options)).toEqual({
      option: 2,
      other: "Magic link",
      reason: "r",
    });
  });
  it("scarta opzioni inesistenti e Altro senza testo", () => {
    expect(toSuggestion({ option: 0, other: "", reason: "r" }, options)).toBeNull();
    expect(toSuggestion({ option: 4, other: "", reason: "r" }, options)).toBeNull();
    expect(toSuggestion({ option: 3, other: "  ", reason: "r" }, options)).toBeNull();
  });
});

describe("suggestionPrompt", () => {
  it("numera le opzioni da 1 e aggiunge le indicazioni solo se ci sono", () => {
    const base = { body: "testo", id: "D2", title: "Login", options };
    expect(suggestionPrompt(base)).toContain("1. SSO aziendale\n2. Email e password");
    expect(suggestionPrompt(base)).not.toContain("Indicazioni dell'utente");
    expect(suggestionPrompt({ ...base, notes: "meglio SSO" })).toContain("Indicazioni dell'utente:\nmeglio SSO");
  });
});
