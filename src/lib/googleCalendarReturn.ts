/** postMessage type sent by the OAuth return page to the opener window. */
export const GCAL_RESULT_MESSAGE = "ads:gcal-oauth-result";
/** sessionStorage key holding the page where the connection started. */
export const GCAL_RETURN_PATH_KEY = "ads:gcal-return-path";

export type GcalReturnStatus = "success" | "error" | "denied";

export function parseReturnStatus(value: string | null): GcalReturnStatus {
  return value === "success" || value === "denied" ? value : "error";
}

/** Only same-app relative paths are accepted as a return target. */
export function safeReturnPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/agenda";
  if (raw.startsWith("/google-calendar/retorno")) return "/agenda";
  return raw;
}
