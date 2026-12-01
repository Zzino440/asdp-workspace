"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type PasswordState = { error: string | null };

// Stesse regole di [auth] in supabase/config.toml: almeno 10 caratteri, minuscole, maiuscole e cifre.
const PASSWORD_RULE = "La password deve avere almeno 10 caratteri, con lettere minuscole, maiuscole e cifre.";
const strong = z
  .string()
  .min(10)
  .regex(/[a-z]/)
  .regex(/[A-Z]/)
  .regex(/\d/);

export async function setPassword(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const parsed = z.object({ password: z.string(), confirm: z.string() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: PASSWORD_RULE };
  if (!strong.safeParse(parsed.data.password).success) return { error: PASSWORD_RULE };
  if (parsed.data.password !== parsed.data.confirm) return { error: "La conferma non coincide con la password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error?.code === "weak_password") return { error: PASSWORD_RULE };
  if (error) return { error: "Impossibile impostare la password. Riapri il link dell'invito." };

  redirect("/dashboard");
}
