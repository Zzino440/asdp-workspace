"use client";

import { useEffect, useId, useState, type ComponentProps, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";

// Blocco ```mermaid in lettura: il diagramma disegnato, con «Codice» che mostra il testo. Finché
// mermaid non ha finito (e se la sintassi è sbagliata) resta il blocco di codice. La libreria si
// scarica solo quando una pagina ha un diagramma.
export function MermaidDiagram({ code, ...box }: { code: string } & ComponentProps<"div">) {
  const id = `mermaid-${useId().replace(/\W/g, "")}`;
  const [result, setResult] = useState<{ code: string; svg?: string; error?: string } | null>(null);
  const [showCode, setShowCode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        const root = getComputedStyle(document.documentElement);
        const token = (name: string) => root.getPropertyValue(name).trim();
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          suppressErrorRendering: true,
          theme: "base",
          fontFamily: getComputedStyle(document.body).fontFamily,
          themeVariables: {
            darkMode: true,
            background: token("--card"),
            primaryColor: token("--muted"),
            primaryTextColor: token("--foreground"),
            primaryBorderColor: token("--border"),
            secondaryColor: token("--card"),
            tertiaryColor: token("--card"),
            lineColor: token("--muted-foreground"),
            textColor: token("--foreground"),
            edgeLabelBackground: token("--card"),
            noteBkgColor: token("--muted"),
            noteTextColor: token("--foreground"),
            noteBorderColor: token("--border"),
            // Piatto come il resto dell'app: niente sfumatura sul bordo né ombra sui nodi.
            useGradient: false,
            dropShadow: "none",
          },
        });
        const { svg } = await mermaid.render(id, code);
        if (!cancelled) setResult({ code, svg });
      } catch (error) {
        if (!cancelled) setResult({ code, error: error instanceof Error ? error.message.split("\n")[0] : String(error) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, id]);

  const current = result?.code === code ? result : null;
  return (
    <div {...box} className="my-3 flex flex-col gap-2">
      {current?.svg && (
        <>
          <div
            // Su schermi stretti il diagramma non si rimpicciolisce sotto container-xl (o la sua
            // larghezza naturale, se è più piccolo): scorre nel riquadro, come le tabelle.
            className="overflow-x-auto rounded-md border p-3 [&>svg]:mx-auto [&>svg]:h-auto [&>svg]:min-w-[min(var(--natural),var(--container-xl))]"
            style={{ "--natural": /max-width:\s*([\d.]+px)/.exec(current.svg)?.[1] ?? "0px" } as CSSProperties}
            dangerouslySetInnerHTML={{ __html: current.svg }}
          />
          <Button type="button" variant="ghost" size="sm" className="self-end" onClick={() => setShowCode(!showCode)}>
            {showCode ? "Nascondi codice" : "Codice"}
          </Button>
        </>
      )}
      {(showCode || !current?.svg) && (
        <pre className="overflow-x-auto rounded-md bg-muted p-3 text-sm">
          <code className="font-mono">{code}</code>
        </pre>
      )}
      {current?.error && <p className="text-xs text-destructive">Diagramma non valido: {current.error}</p>}
    </div>
  );
}
