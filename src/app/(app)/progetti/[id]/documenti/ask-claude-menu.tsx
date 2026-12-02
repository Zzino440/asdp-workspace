"use client";

import { ChevronDown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { copyPrompt } from "../copy-prompt-button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// Richieste pronte per Claude sul documento aperto (src/lib/prompts.ts): la voce copia il prompt.
export function AskClaudeMenu({ items }: { items: { label: string; hint: string; prompt: string }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
        <Sparkles />
        Chiedi a Claude
        <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-64">
        {items.map((item) => (
          <DropdownMenuItem key={item.label} onClick={() => copyPrompt(item.prompt)} className="flex-col items-start gap-0">
            {item.label}
            <span className="text-xs text-muted-foreground">{item.hint}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
