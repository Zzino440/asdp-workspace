"use client";

import { useState, useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { setAiEnabled, setCriticalPathEnabled, setIcescrumEnabled } from "./actions";

const SETTINGS = {
  ai: { label: "Funzioni AI", set: setAiEnabled },
  criticalPath: { label: "Percorso critico", set: setCriticalPathEnabled },
  icescrum: { label: "iceScrum", set: setIcescrumEnabled },
};

export function SettingSwitch({ setting, checked, disabled }: { setting: keyof typeof SETTINGS; checked: boolean; disabled?: boolean }) {
  const { label, set } = SETTINGS[setting];
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      <Switch
        aria-label={label}
        checked={checked}
        disabled={disabled || pending}
        onCheckedChange={(value) => startTransition(async () => setError((await set(value)).error))}
      />
      {error && <span className="text-xs text-destructive">{error}</span>}
    </div>
  );
}
