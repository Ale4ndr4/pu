import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ImageOff } from "lucide-react";

export function Foto({ src, alt, className }: { src: string | null; alt: string; className: string }) {
  const [err, setErr] = useState(false);
  if (!src || err)
    return <div className={`flex items-center justify-center bg-muted text-muted-foreground ${className}`}><ImageOff className="h-1/3 w-1/3" /></div>;
  return <img src={src} alt={alt} loading="lazy" onError={() => setErr(true)} className={`object-cover ${className}`} />;
}

export function TipoBadge({ tipo }: { tipo: string }) {
  const entrada = tipo === "Entrada";
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${entrada ? "border-primary/30 bg-primary/10 text-primary" : "border-gold/40 bg-gold/15 text-foreground"}`}>
      {entrada ? <ArrowDownLeft className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}{tipo.toUpperCase()}
    </span>
  );
}
