"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { CircleHelp } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

// Il «?» accanto al titolo di una pagina: apre a lato la sezione della Guida che la spiega.
export function PageHelpSheet({ title, href, children }: { title: string; href: string; children: ReactNode }) {
  return (
    <Sheet>
      <SheetTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label="Aiuto su questa pagina" title="Aiuto su questa pagina" />}
      >
        <CircleHelp />
      </SheetTrigger>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="pr-8">{title}</SheetTitle>
          <SheetDescription>Dalla Guida: cosa trovi in questa pagina.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4">{children}</div>
        <SheetFooter className="border-t">
          <Link href={href} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Apri nella Guida
          </Link>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
