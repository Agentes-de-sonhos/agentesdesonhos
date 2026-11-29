import { useId, useRef, type ReactNode } from "react";
import { Upload, X, FileCheck, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export function Field({ label, value, onChange, multiline, type = "text", placeholder = "" }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean; type?: string; placeholder?: string }) {
  const id = useId();
  return <div className="min-w-0 space-y-2"><Label htmlFor={id}>{label}</Label>{multiline ? <Textarea id={id} value={value} rows={5} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} /> : <Input id={id} value={value} type={type} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />}</div>;
}
export function Choice({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const id = useId();
  return <div className="min-w-0 space-y-2"><Label htmlFor={id}>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger><SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return <div className="min-w-0 space-y-2"><Label htmlFor={id}>{label}</Label><div className="flex items-center gap-2"><input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-card p-1" /><Input aria-label={`${label} hexadecimal`} value={value} maxLength={7} onChange={(e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value); }} className="font-mono" /></div></div>;
}
export function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return <section className="space-y-5 border-b border-border pb-8 last:border-0"><h3 className="text-lg font-semibold text-foreground">{title}</h3>{children}</section>;
}
export function MediaField({ label, value, onChange, certificate = false }: { label: string; value: string; onChange: (v: string) => void; certificate?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  async function load(file?: File) {
    if (!file) return;
    const allowed = certificate ? ["application/pdf", "image/png", "image/jpeg", "image/webp"] : ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) { toast.error("Escolha PNG, JPG ou WebP" + (certificate ? " ou PDF." : ".")); return; }
    if (file.size > 1000000) { toast.error("Nesta prévia, o arquivo deve ter até 1 MB."); return; }
    const reader = new FileReader();
    reader.onerror = () => toast.error("Não foi possível ler o arquivo.");
    reader.onload = () => { if (typeof reader.result === "string") onChange(reader.result); };
    reader.readAsDataURL(file);
  }
  return <div className="space-y-2"><Label htmlFor={id}>{label}</Label><input ref={input} id={id} type="file" accept={certificate ? ".pdf,.png,.jpg,.jpeg,.webp" : ".png,.jpg,.jpeg,.webp"} className="sr-only" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ""; }} /><div className="flex min-h-28 items-center gap-4 rounded-md border border-dashed border-border bg-muted/40 p-4">{value.startsWith("data:image/") ? <img src={value} alt={label} className="h-20 w-28 object-contain" /> : value ? <FileCheck className="h-8 w-8 text-success" /> : <ImageIcon className="h-8 w-8 text-muted-foreground" />}<div className="flex min-w-0 flex-wrap items-center gap-2"><Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}><Upload />{value ? "Substituir" : "Escolher arquivo"}</Button>{value && <Button type="button" variant="ghost" size="icon" aria-label={`Remover ${label}`} title={`Remover ${label}`} onClick={() => onChange("")}><X /></Button>}</div></div></div>;
}