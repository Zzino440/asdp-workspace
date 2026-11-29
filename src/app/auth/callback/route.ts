import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

// Ritorno dall'accesso con Microsoft: scambia il codice con la sessione. Se Supabase ha rifiutato
// (es. hook before_user_created) arriva senza codice, con ?error=...
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next") ?? "";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(safeNext(next));
  }

  // La pagina di ritorno resta, così un secondo tentativo torna dove si voleva andare.
  redirect(`/login?error=microsoft${safeNext(next, "") ? `&next=${encodeURIComponent(next)}` : ""}`);
}
