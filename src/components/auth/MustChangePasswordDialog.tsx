import { FormEvent, useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { isActiveImpersonatingUser } from "@/lib/impersonation";
import { mustChangePassword, securePasswordError } from "../../../supabase/functions/_shared/passwordChangeRules";

/**
 * Janela obrigatória: aparece enquanto a senha da conta for a provisória
 * definida pelo administrador. Não fecha até a pessoa criar a própria senha.
 */
export function MustChangePasswordDialog() {
  const { user, signOut } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  if (!user || done || !mustChangePassword(user.app_metadata) || isActiveImpersonatingUser(user.id)) {
    return null;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const invalid = securePasswordError(password) ?? (password !== confirm ? "As senhas não conferem" : null);
    if (invalid) return setError(invalid);
    setError(null);
    setSaving(true);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("account-password-change", {
        body: { new_password: password },
      });
      let message: string | null = data?.error ?? null;
      if (invokeError && !message) {
        const body = await (invokeError as { context?: Response }).context?.json?.().catch(() => null);
        message = body?.error ?? "Não foi possível salvar a nova senha. Tente novamente.";
      }
      if (message) return setError(message);
      // Atualiza a sessão com a marcação já removida; se ela tiver sido encerrada, entra de novo.
      const { error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError && user.email) {
        await supabase.auth.signInWithPassword({ email: user.email, password });
      }
      setDone(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open>
      <DialogContent
        hideClose
        className="sm:max-w-md"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <KeyRound className="h-5 w-5" />
          </div>
          <DialogTitle>Crie a sua senha</DialogTitle>
          <DialogDescription>
            Sua senha atual é provisória. Para continuar, crie uma senha segura que só você conheça.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="must-change-new">Nova senha</Label>
            <div className="relative">
              <Input
                id="must-change-new"
                type={visible ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres, com letras e números.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="must-change-confirm">Confirmar nova senha</Label>
            <Input
              id="must-change-confirm"
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar nova senha
          </Button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="block w-full text-center text-xs text-muted-foreground hover:text-foreground"
          >
            Sair da conta
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
