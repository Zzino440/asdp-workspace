"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";

// Copia il link di un file (SharePoint, o la pagina del file di supporto nell'app).
export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Copia link"
      title="Copia link"
      onClick={async () => {
        await navigator.clipboard.writeText(new URL(url, window.location.origin).href);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check /> : <Link2 />}
    </Button>
  );
}
