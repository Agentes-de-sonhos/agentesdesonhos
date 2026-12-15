import type {
  TravelFile,
  TravelFileListItem,
  TravelFileService,
  TravelFileServiceStatus,
  TravelFileStatus,
} from "@/types/travelFile";
import { FILE_STATUS_LABELS, SERVICE_STATUS_LABELS } from "@/lib/travelFiles";

/**
 * Fluxo operacional do File (processo de reserva).
 * O File é o registro central: aqui vivem apenas as regras de leitura e de
 * sugestão de etapa — nenhuma consulta e nenhuma estrutura nova de dados.
 */
export const FILE_STATUS_ORDER: TravelFileStatus[] = [
  "request_received",
  "awaiting_reconfirmation",
  "partially_available",
  "awaiting_client",
  "sale_confirmed",
  "in_operation",
  "trip_completed",
];

export const FINAL_FILE_STATUSES: TravelFileStatus[] = ["trip_completed", "cancelled"];

export function isFinalFileStatus(status: TravelFileStatus): boolean {
  return FINAL_FILE_STATUSES.includes(status);
}

/** Posição da etapa na régua (1..7). Cancelada fica fora da régua. */
export function fileStatusStep(status: TravelFileStatus): number {
  const index = FILE_STATUS_ORDER.indexOf(status);
  return index < 0 ? 0 : index + 1;
}

/** Próximo passo natural sugerido — nunca bloqueia a escolha manual da agência. */
export function nextFileStatus(status: TravelFileStatus): TravelFileStatus | null {
  if (status === "cancelled") return null;
  // Rascunho fica fora da régua: o passo natural é começar a reconfirmação.
  if (status === "draft") return "awaiting_reconfirmation";
  const index = FILE_STATUS_ORDER.indexOf(status);
  if (index < 0 || index >= FILE_STATUS_ORDER.length - 1) return null;
  return FILE_STATUS_ORDER[index + 1];
}

/**
 * Sugestão de etapa a partir dos serviços.
 * A decisão final é sempre da agência: isto apenas orienta a operação.
 */
export function suggestFileStatusFromServices(
  services: Pick<TravelFileService, "status">[],
): TravelFileStatus | null {
  if (services.length === 0) return null;
  const statuses = services.map((s) => s.status);
  const every = (fn: (s: TravelFileServiceStatus) => boolean) => statuses.every(fn);
  const some = (fn: (s: TravelFileServiceStatus) => boolean) => statuses.some(fn);

  if (every((s) => s === "cancelled")) return "cancelled";
  if (every((s) => ["booked", "paid", "issued", "delivered"].includes(s))) return "sale_confirmed";
  if (some((s) => s === "awaiting_client") || some((s) => s === "amount_changed")) {
    return "awaiting_client";
  }
  if (some((s) => s === "unavailable") && some((s) => s === "available")) {
    return "partially_available";
  }
  if (some((s) => s === "reconfirming")) return "awaiting_reconfirmation";
  if (every((s) => s === "requested")) return "request_received";
  return null;
}

export interface TravelFileFinancials {
  requested: number;
  reconfirmed: number;
  sold: number;
  cost: number;
  commission: number;
  /** Margem = venda − custo. Só faz sentido quando existe custo informado. */
  margin: number;
  /**
   * Algum serviço tem custo informado? Sem isso a margem é DESCONHECIDA e não
   * pode ser apresentada (senão ela viraria a própria receita).
   */
  costKnown: boolean;
  /** Diferença entre reconfirmado e solicitado: alerta de reajuste. */
  variation: number;
}

const num = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** Consolidação financeira do file a partir dos serviços congelados. */
export function summarizeServiceFinancials(services: TravelFileService[]): TravelFileFinancials {
  let requested = 0;
  let reconfirmed = 0;
  let sold = 0;
  let cost = 0;
  let commission = 0;
  let costKnown = false;

  for (const service of services) {
    if (service.status === "cancelled") continue;
    const req = num(service.requested_amount);
    const rec = service.reconfirmed_amount == null ? req : num(service.reconfirmed_amount);
    requested += req;
    reconfirmed += rec;
    sold += service.sold_amount == null ? rec : num(service.sold_amount);
    if (service.cost_amount != null) costKnown = true;
    cost += num(service.cost_amount);
    commission += num(service.commission_amount);
  }

  return {
    requested,
    reconfirmed,
    sold,
    cost,
    commission,
    margin: sold - cost,
    costKnown,
    variation: reconfirmed - requested,
  };
}


/** Consolidação financeira de um grupo de moeda (nunca mistura moedas). */
export interface TravelFileCurrencyFinancials extends TravelFileFinancials {
  currency: string;
  servicesCount: number;
}

/**
 * Agrupa os serviços por moeda e aplica o MESMO cálculo por grupo.
 * Valores em moedas diferentes nunca são somados nem convertidos: sem taxa
 * de câmbio, cada moeda tem o seu próprio total.
 */
export function groupServiceFinancialsByCurrency(
  services: TravelFileService[],
  fallbackCurrency = "BRL",
): TravelFileCurrencyFinancials[] {
  const groups = new Map<string, TravelFileService[]>();
  for (const service of services) {
    if (service.status === "cancelled") continue;
    const currency = (service.currency || fallbackCurrency || "BRL").toUpperCase();
    const bucket = groups.get(currency);
    if (bucket) bucket.push(service);
    else groups.set(currency, [service]);
  }

  const fallback = (fallbackCurrency || "BRL").toUpperCase();
  return Array.from(groups.entries())
    .sort(([a], [b]) => (a === fallback ? -1 : b === fallback ? 1 : a.localeCompare(b)))
    .map(([currency, list]) => ({
      currency,
      servicesCount: list.length,
      ...summarizeServiceFinancials(list),
    }));
}


export interface ReservasIndicators {
  total: number;
  unread: number;
  newRequests: number;
  awaitingReconfirmation: number;
  awaitingClient: number;
  confirmed: number;
  inOperation: number;
  cancelled: number;
  requestedAmount: number;
  confirmedAmount: number;
  currency: string;
}

/** Indicadores da Central de Reservas (somente leitura da lista já carregada). */
export function summarizeReservas(files: TravelFileListItem[]): ReservasIndicators {
  const has = (status: TravelFileStatus) => files.filter((f) => f.status === status).length;
  const confirmedStatuses: TravelFileStatus[] = ["sale_confirmed", "in_operation", "trip_completed"];

  return {
    total: files.length,
    unread: files.filter((f) => f.unread).length,
    newRequests: has("request_received"),
    awaitingReconfirmation: has("awaiting_reconfirmation") + has("partially_available"),
    awaitingClient: has("awaiting_client"),
    confirmed: has("sale_confirmed"),
    inOperation: has("in_operation"),
    cancelled: has("cancelled"),
    requestedAmount: files
      .filter((f) => f.status !== "cancelled")
      .reduce((sum, f) => sum + num(f.requested_amount), 0),
    confirmedAmount: files
      .filter((f) => confirmedStatuses.includes(f.status))
      .reduce(
        (sum, f) => sum + num(f.final_sale_amount ?? f.reconfirmed_amount ?? f.requested_amount),
        0,
      ),
    currency: files[0]?.currency || "BRL",
  };
}

/** Idade da solicitação em dias completos — usada para o alerta de atraso. */
export function fileAgeInDays(file: Pick<TravelFile, "opened_at">, now = new Date()): number {
  const opened = new Date(file.opened_at).getTime();
  if (!Number.isFinite(opened)) return 0;
  return Math.max(0, Math.floor((now.getTime() - opened) / 86400000));
}

/** Solicitação nova parada há 2 dias ou mais merece destaque na lista. */
export function isFileOverdue(
  file: Pick<TravelFile, "opened_at" | "status">,
  now = new Date(),
): boolean {
  // Rascunho é cadastro interno em andamento: nunca entra no alerta de
  // "aguardando tratamento", que existe para solicitações de clientes.
  if (file.status === "draft") return false;
  if (isFinalFileStatus(file.status) || file.status === "sale_confirmed") return false;
  return fileAgeInDays(file, now) >= 2;
}

const teamName = (id: string | null | undefined, directory: Record<string, string>): string =>
  (id && directory[id]) || "responsável não definido";

/** Descrição em linguagem de negócio de cada evento do histórico. */
export function describeFileEvent(
  event: { event_type: string; payload?: Record<string, unknown> | null },
  directory: Record<string, string> = {},
): string {
  const payload = (event.payload || {}) as Record<string, any>;
  const fileStatus = (v: unknown) => FILE_STATUS_LABELS[v as TravelFileStatus] ?? String(v ?? "—");
  const serviceStatus = (v: unknown) =>
    SERVICE_STATUS_LABELS[v as TravelFileServiceStatus] ?? String(v ?? "—");

  switch (event.event_type) {
    case "request_received":
      return "Solicitação recebida do cliente";
    case "request_superseded":
      return "Solicitação anterior substituída por nova revisão";
    case "crm_opportunity_linked":
      return "Oportunidade vinculada no CRM";
    case "site_package_check": return "Conferência do pacote iniciada";
    case "site_package_conditions": return "Condições reconfirmadas e apresentadas ao cliente";
    case "site_package_unavailable": return payload.note ? `Pacote indisponível: ${String(payload.note)}` : "Pacote indisponível";
    case "site_package_accept": return "Aceite do cliente registrado";
    case "site_package_book": return "Confirmação do fornecedor registrada";
    case "site_package_receipt": return "Recebimento do cliente registrado";
    case "file_status_changed":
      return `Etapa alterada de "${fileStatus(payload.from)}" para "${fileStatus(payload.to)}"${
        payload.reason ? ` — ${payload.reason}` : ""
      }`;
    case "file_responsible_changed":
      return `Responsável comercial alterado para ${teamName(payload.to, directory)}`;
    case "file_operations_responsible_changed":
      return `Responsável pela operação alterado para ${teamName(payload.to, directory)}`;
    case "service_status_changed":
      return `${payload.service_name || "Serviço"}: "${serviceStatus(payload.from)}" → "${serviceStatus(payload.to)}"`;
    case "service_amounts_changed":
      return `${payload.service_name || "Serviço"}: valores atualizados`;
    // Histórico das reservas cadastradas na Central (origem manual).
    case "file_created_manual":
      return "Reserva cadastrada na Central de Solicitações";
    case "file_data_changed":
      return "Dados da reserva atualizados";
    case "file_service_added":
      return `Serviço acrescentado: ${payload.product_name || "sem nome"}`;
    case "file_service_changed":
      return `Serviço atualizado: ${payload.product_name || "sem nome"}`;
    default:
      return event.event_type;
  }
}

/**
 * Rótulo curto dos totais por moeda (lista da Central). Cada moeda aparece
 * separada: sem taxa de câmbio, somar ou converter seria informação errada.
 */
export function manualTotalsLabel(
  groups: { currency: string; requested?: number; reconfirmed?: number; sold?: number }[],
  format: (value: number, currency: string) => string,
): string {
  if (!groups || groups.length === 0) return "Sem valores lançados";
  return groups
    .map((g) => format(num(g.sold ?? g.reconfirmed ?? g.requested), g.currency))
    .join(" · ");
}
