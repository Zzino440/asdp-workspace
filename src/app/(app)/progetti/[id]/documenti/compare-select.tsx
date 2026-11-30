"use client";

import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// «Rispetto a»: la versione più vecchia con cui confrontare quella aperta dalla Cronologia.
export function CompareSelect(props: { value: string; items: { value: string; label: string; href: string }[] }) {
  const router = useRouter();
  return (
    <Select
      items={props.items}
      value={props.value}
      onValueChange={(value) => router.push(props.items.find((i) => i.value === value)!.href)}
    >
      <SelectTrigger size="sm" aria-label="Rispetto a" className="max-w-64">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {props.items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
