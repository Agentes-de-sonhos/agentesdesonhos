import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** Botão padrão das criações por conversa com IA: azul com contorno neon e etiqueta "Em teste". */
export function AiCreateButton({ to, label, className }: { to: string; label: string; className?: string }) {
  return (
    <Link to={to} className={cn("btn-ai-neon", className)}>
      <Sparkles className="h-4 w-4 shrink-0" />
      {label}
      <span className="btn-ai-neon-tag">Em teste</span>
    </Link>
  );
}
