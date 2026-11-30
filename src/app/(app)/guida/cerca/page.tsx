import { readFileSync } from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import Link from "next/link";
import { GUIDA, guidaHref, searchGuida } from "@/lib/guida";
import { GuidaNav } from "../guida-page";
import { ContentSkeleton } from "@/components/skeletons";

export const metadata = { title: "Cerca · Guida" };

// Risultati della ricerca nella Guida: indice a sinistra come nelle pagine, risultati al centro.
// Il testo cercato sta nell'indirizzo (?q=…), letto dietro <Suspense> (Cache Components).
export default function GuidaCercaPage({ searchParams }: PageProps<"/guida/cerca">) {
  return (
    <Suspense fallback={<ContentSkeleton />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/guida/cerca">["searchParams"] }) {
  const { q } = await searchParams;
  const query = String(Array.isArray(q) ? q[0] : (q ?? "")).trim();
  const hits = searchGuida(
    GUIDA.map((page) => ({ page, body: readFileSync(path.join(process.cwd(), "src/content/guida", `${page.file}.md`), "utf-8") })),
    query,
  );

  return (
    <div className="flex gap-8">
      <nav aria-label="Indice della guida" className="hidden w-56 shrink-0 lg:block">
        <div className="sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto">
          <GuidaNav current={null} query={query} />
        </div>
      </nav>

      <article className="flex min-w-0 max-w-3xl flex-1 flex-col gap-6">
        <details className="rounded-md border lg:hidden">
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Indice della guida</summary>
          <div className="border-t p-3">
            <GuidaNav current={null} query={query} />
          </div>
        </details>

        <div>
          <p className="text-sm text-muted-foreground">Guida</p>
          <h1 className="mt-1 text-3xl font-semibold">{query ? `Risultati per «${query}»` : "Cerca nella Guida"}</h1>
        </div>

        {hits.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {query ? "Nessun risultato: prova con una parola sola o con un sinonimo." : "Scrivi cosa cerchi nella casella dell'indice."}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-lg border">
            {hits.map((hit, i) => (
              <li key={i}>
                <Link href={guidaHref(hit.slug)} className="flex flex-col gap-0.5 px-4 py-3 hover:bg-muted">
                  <span className="font-medium">
                    {hit.titolo}
                    {hit.sezione && <span className="font-normal text-muted-foreground"> › {hit.sezione}</span>}
                  </span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">{hit.riga}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </article>
    </div>
  );
}
