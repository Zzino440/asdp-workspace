const PAGE = 1000; // max_rows di PostgREST: oltre, le righe si perdono senza errore.

// Legge tutte le righe a pagine, per non fermarsi al tetto di max_rows. La query deve avere un
// ordine stabile, altrimenti le pagine possono saltare o ripetere righe.
export async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null }>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data } = await page(from, from + PAGE - 1);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return rows;
  }
}
