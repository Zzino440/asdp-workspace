import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Link dell'email di invito (supabase/templates/invite.html): verifica il token, apre la
// sessione e manda a impostare la password.
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type") as EmailOtpType | null;

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) redirect("/imposta-password");
  }

  // Link scaduto o già usato: il login lo spiega (la password non c'è ancora).
  redirect("/login?error=invito");
}
