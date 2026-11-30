import { readFileSync } from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { GUIDA, GUIDA_AIUTO, guidaHref, guidaSection } from "@/lib/guida";
import { getPreferences } from "@/lib/preferences";
import { PageHelpSheet } from "./page-help-sheet";

// Aiuto di una pagina: la sezione della Guida indicata in GUIDA_AIUTO, in un pannello laterale.
// Non compare se l'utente ha spento gli aiuti in Preferenze. La lettura della preferenza sta
// dietro <Suspense> (Cache Components).
export function PageHelp({ page }: { page: keyof typeof GUIDA_AIUTO }) {
  return (
    <Suspense fallback={null}>
      <Help page={page} />
    </Suspense>
  );
}

async function Help({ page }: { page: keyof typeof GUIDA_AIUTO }) {
  if (!(await getPreferences()).showHelp) return null;
  const { slug, heading } = GUIDA_AIUTO[page];
  const file = GUIDA.find((p) => p.slug === slug)!.file;
  const text = guidaSection(readFileSync(path.join(process.cwd(), "src/content/guida", `${file}.md`), "utf-8"), heading);
  if (!text) return null;
  return (
    <PageHelpSheet title={heading} href={guidaHref(slug)}>
      <Markdown>{text}</Markdown>
    </PageHelpSheet>
  );
}
