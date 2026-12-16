/**
 * O cliente do backend não usa timeout nem cancelamento nas gravações, então um
 * "AbortError" numa gravação significa que a requisição nem saiu: a espera pela
 * sessão (trava de 10s do auth) estourou antes do envio. Repetir é seguro apenas
 * em operações idempotentes (update/delete por id).
 */
export function isRequestAbortError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  if (name === "AbortError") return true;
  return typeof message === "string" && message.startsWith("AbortError");
}

export const ABORTED_WRITE_MAX_RETRIES = 2;

/** `retry` do React Query para gravações idempotentes. */
export function retryAbortedWrite(failureCount: number, error: unknown): boolean {
  return failureCount < ABORTED_WRITE_MAX_RETRIES && isRequestAbortError(error);
}

export const ABORTED_WRITE_MESSAGE =
  "A conexão demorou para responder e a alteração não foi salva. Tente salvar novamente.";

/** Mensagem para o usuário: troca o erro técnico de interrupção por um texto claro. */
export function writeErrorMessage(error: unknown): string {
  if (isRequestAbortError(error)) return ABORTED_WRITE_MESSAGE;
  return (error as { message?: string } | null)?.message ?? "";
}
