import { useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  GCAL_RESULT_MESSAGE,
  GCAL_RETURN_PATH_KEY,
  parseReturnStatus,
  safeReturnPath,
} from "@/lib/googleCalendarReturn";

const COPY = {
  success: { title: "Google Calendário conectado com sucesso", text: "Voltando para a sua gestão…" },
  denied: { title: "Conexão cancelada", text: "Nenhuma permissão foi concedida. Você pode tentar novamente quando quiser." },
  error: { title: "Não foi possível conectar", text: "Algo deu errado na conexão com o Google. Tente novamente." },
} as const;

export default function GoogleCalendarRetorno() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const status = parseReturnStatus(params.get("status"));
  const returnPath = useMemo(() => {
    try {
      return safeReturnPath(sessionStorage.getItem(GCAL_RETURN_PATH_KEY));
    } catch {
      return "/agenda";
    }
  }, []);

  useEffect(() => {
    // Popup flow: hand the result to the window that started it and close.
    if (window.opener && !window.opener.closed) {
      try {
        window.opener.postMessage({ type: GCAL_RESULT_MESSAGE, status }, window.location.origin);
        window.close();
        return;
      } catch { /* fall through to same-tab flow */ }
    }
    if (status === "success") {
      const t = setTimeout(() => navigate(returnPath, { replace: true }), 1800);
      return () => clearTimeout(t);
    }
  }, [status, navigate, returnPath]);

  const copy = COPY[status];
  return (
    <main className="flex min-h-screen items-center justify-center bg-white p-6">
      <div className="w-full max-w-sm space-y-4 text-center">
        {status === "success" ? (
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
        ) : (
          <XCircle className="mx-auto h-12 w-12 text-destructive" />
        )}
        <h1 className="text-xl font-semibold text-foreground">{copy.title}</h1>
        <p className="text-sm text-muted-foreground">{copy.text}</p>
        {status === "success" ? (
          <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <div className="flex justify-center gap-2">
            <Button variant="outline" onClick={() => navigate(returnPath, { replace: true })}>
              Voltar
            </Button>
            <Button onClick={() => navigate(returnPath, { replace: true, state: { retryGoogleConnect: true } })}>
              Tentar novamente
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
