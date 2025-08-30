"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CopyPublicLink({ slug }: { slug: string }) {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";
  const url = `${base}/c/${slug}`;
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
      <Input readOnly value={url} />
      <Button type="button" onClick={onCopy}>
        {copied ? "Copiado!" : "Copiar link"}
      </Button>
      <a href={url} target="_blank" rel="noreferrer">
        <Button type="button" variant="secondary">Abrir</Button>
      </a>
    </div>
  );
}
