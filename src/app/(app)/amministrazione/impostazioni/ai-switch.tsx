"use client";

import { useState, useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { setAiEnabled } from "./actions";

export function AiSwitch({ checked, disabled }: { checked: boolean; disabled?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      <Switch
        aria-label="Funzioni AI"
        checked={checked}
        disabled={disabled || pending}
        onCheckedChange={(value) => startTransition(async () => setError((await setAiEnabled(value)).error))}
      />
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
