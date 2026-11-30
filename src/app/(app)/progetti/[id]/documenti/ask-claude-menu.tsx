"use client";

import { ChevronDown, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// Richieste pronte per Claude sul documento aperto (src/lib/prompts.ts): la voce copia il prompt.
export function AskClaudeMenu({ items }: { items: { label: string; hint: string; prompt: string }[] }) {
  const copy = async (prompt: string) => {
    // Senza permesso sugli appunti (browser o pagina non sicura) il testo si copia a mano.
    const ok = await navigator.clipboard.writeText(prompt).then(
      () => true,
      () => false,
    );
    if (!ok) return window.prompt("Copia il prompt e incollalo in Claude:", prompt);
    toast.success("Prompt copiato: incollalo in Claude.");
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
        <Sparkles />
        Chiedi a Claude
        <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-64">
        {items.map((item) => (
          <DropdownMenuItem key={item.label} onClick={() => copy(item.prompt)} className="flex-col items-start gap-0">
            {item.label}
            <span className="text-xs text-muted-foreground">{item.hint}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
