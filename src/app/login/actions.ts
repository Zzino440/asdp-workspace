"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type LoginState = { error: string | null };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Inserisci email e password valide." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error?.code === "user_banned") {
    return { error: "Account sospeso. Contatta un amministratore." };
  }
  if (error) {
    return { error: "Credenziali non valide." };
  }

  redirect(safeNext(String(formData.get("next") ?? "")));
}

// Accesso con Microsoft (provider azure di Supabase Auth): al primo accesso crea l'utente, se
// l'hook before_user_created lo consente. Il ritorno passa da /auth/callback.
export async function loginWithMicrosoft(formData: FormData) {
  const next = String(formData.get("next") ?? "");
  const callback = new URL("/auth/callback", (await headers()).get("origin") ?? "");
  if (safeNext(next, "")) callback.searchParams.set("next", next);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "azure",
    // profile: nome e cognome, che handle_new_user copia nel profilo.
    options: { scopes: "email profile", redirectTo: callback.toString() },
  });
  // Con l'errore si tiene la pagina di ritorno (es. il consenso OAuth di Claude).
  redirect(error ? loginError(next) : data.url);
}

const loginError = (next: string) =>
  `/login?error=microsoft${safeNext(next, "") ? `&next=${encodeURIComponent(next)}` : ""}`;

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
