"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { setShowHelp, setWelcomeDismissed } from "./actions";

export function HelpSwitch({ checked }: { checked: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      <Switch
        aria-label="Mostra aiuti e suggerimenti"
        checked={checked}
        disabled={pending}
        onCheckedChange={(value) => startTransition(async () => setError((await setShowHelp(value)).error))}
      />
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}

export function ShowWelcomeButton() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => startTransition(async () => setError((await setWelcomeDismissed(false)).error))}
      >
        Rivedi il benvenuto
      </Button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
