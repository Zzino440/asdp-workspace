"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

// Copia la richiesta per Claude e dice cosa farne; true se copiata. Senza permesso sugli appunti
// (browser o pagina non sicura) il testo si copia a mano.
export async function copyPrompt(prompt: string) {
  const ok = await navigator.clipboard.writeText(prompt).then(
    () => true,
    () => false,
  );
  if (!ok) {
    window.prompt("Copia il prompt e incollalo in Claude:", prompt);
    return false;
  }
  toast.success("Prompt copiato: incollalo in una nuova chat di Claude e invia.");
  return true;
}

// Copia negli appunti la richiesta pronta per Claude.
export function CopyPromptButton({
  prompt,
  label = "Copia prompt per Claude",
  variant = "default",
}: {
  prompt: string;
  label?: string;
  variant?: "default" | "outline" | "ghost";
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant={variant}
      size={variant === "ghost" ? "sm" : "default"}
      onClick={async () => {
        if (!(await copyPrompt(prompt))) return;
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "Copiato" : label}
    </Button>
  );
}
