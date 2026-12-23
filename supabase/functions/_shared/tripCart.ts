/**
 * Regras puras da cesta "Minha Viagem" (site da agência). Sem imports: o mesmo
 * módulo valida os itens no servidor (`client-area-auth`) e no navegador
 * (`src/lib/tripCart.ts`). A cesta é um PEDIDO DE COTAÇÃO: nunca leva preço.
 */

export const TRIP_CART_MAX_ITEMS = 20

/** Serviços que podem entrar na cesta (os mesmos do pedido avulso do site). */
export const TRIP_CART_SERVICE_KEYS = [
  'aereo', 'hospedagem', 'carro', 'transfer', 'ingressos', 'seguro', 'cruzeiros', 'pacotes',
] as const

export const TRIP_CART_SERVICE_LABELS: Record<string, string> = {
  aereo: 'Passagem aérea',
  hospedagem: 'Hospedagem',
  carro: 'Locação de carro',
  transfer: 'Transfer',
  ingressos: 'Ingressos',
  seguro: 'Seguro viagem',
  cruzeiros: 'Cruzeiro',
  pacotes: 'Pacote',
}

/**
 * Agências que mantêm o próprio fluxo de pedidos e ficam FORA da cesta.
 * A identidade estável é o id do titular (igual no site, na conta do cliente e
 * no CRM); domínios e slug entram só como reforço para os mesmos endereços.
 * 100 Limites Viagens: carrinho Portugal próprio, nunca migrado.
 */
export const TRIP_CART_EXCLUDED_AGENCY_IDS: readonly string[] = ['9433421c-2252-4030-acab-135c03ab009e']
export const TRIP_CART_EXCLUDED_HOSTS: readonly string[] = ['100limites.tur.br']
export const TRIP_CART_EXCLUDED_SLUGS: readonly string[] = ['100-limites-viagens']

const lower = (raw: unknown): string => (typeof raw === 'string' ? raw.trim().toLowerCase() : '')
const bareHost = (raw: unknown): string => lower(raw).replace(/:\d+$/, '').replace(/\.$/, '').replace(/^www\./, '')

export function tripCartAgencyExcluded(agencyId: unknown): boolean {
  return TRIP_CART_EXCLUDED_AGENCY_IDS.includes(lower(agencyId))
}

export interface TripCartAgencyContext {
  /** Id do titular da agência, devolvido pelo servidor ao resolver o site. */
  user_id?: string | null
  hostname?: string | null
  agency_slug?: string | null
  public_slug?: string | null
}

/**
 * Regra ÚNICA de liberação da cesta: toda agência com site ativo resolvido pelo
 * servidor (domínio próprio ou endereço compartilhado por slug), sem lista de
 * sites. Ficam fora as agências excluídas e os endereços sintéticos de prévia
 * (`*.local`), que nunca enviam pedidos.
 */
export function tripCartEligible(agency: TripCartAgencyContext | null | undefined): boolean {
  if (!agency) return false
  const id = lower(agency.user_id)
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) return false
  const host = bareHost(agency.hostname)
  if (!host || !host.includes('.') || host.endsWith('.local')) return false
  if (tripCartAgencyExcluded(id) || TRIP_CART_EXCLUDED_HOSTS.includes(host)) return false
  return ![agency.agency_slug, agency.public_slug].some((slug) => TRIP_CART_EXCLUDED_SLUGS.includes(lower(slug)))
}

/**
 * Criação de conta pelo site. A escolha gravada pelo titular sempre vale
 * (ligada ou desligada). Sem escolha gravada, vale o padrão: ligado nas
 * agências com a cesta e desligado nas agências excluídas.
 */
export function effectiveSelfSignup(agencyId: unknown, stored: boolean | null | undefined): boolean {
  if (stored === true || stored === false) return stored
  return !tripCartAgencyExcluded(agencyId)
}

export interface TripCartItem {
  id: string
  service_key: string
  /** Nome curto do item (ex.: "Hospedagem"). */
  title: string
  /** Detalhes informados pelo cliente (datas, pessoas, opções), em texto. */
  summary: string
  destination?: string
  added_at: string
}

const text = (raw: unknown, max: number): string =>
  typeof raw === 'string' ? raw.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''

/** Mantém só itens válidos, sem duplicar ids e dentro do limite. */
export function sanitizeTripItems(raw: unknown): TripCartItem[] {
  if (!Array.isArray(raw)) return []
  const out: TripCartItem[] = []
  const seen = new Set<string>()
  for (const entry of raw) {
    if (out.length >= TRIP_CART_MAX_ITEMS) break
    if (!entry || typeof entry !== 'object') continue
    const e = entry as Record<string, unknown>
    const id = text(e.id, 60)
    const service_key = text(e.service_key, 40).toLowerCase()
    const title = text(e.title, 120)
    if (!/^[a-z0-9-]{6,60}$/i.test(id) || seen.has(id)) continue
    if (!(TRIP_CART_SERVICE_KEYS as readonly string[]).includes(service_key) || !title) continue
    seen.add(id)
    const destination = text(e.destination, 200)
    const added = text(e.added_at, 40)
    out.push({
      id, service_key, title,
      summary: text(e.summary, TRIP_CART_ITEM_LINE_MAX),
      ...(destination ? { destination } : {}),
      added_at: Number.isNaN(Date.parse(added)) ? new Date(0).toISOString() : added,
    })
  }
  return out
}

/** Acrescenta itens respeitando o limite; informa quantos não couberam. */
export function addTripItems(current: TripCartItem[], incoming: TripCartItem[]) {
  const items = sanitizeTripItems([...current, ...incoming])
  const added = items.length - sanitizeTripItems(current).length
  return { items, added, rejected: Math.max(0, sanitizeTripItems(incoming).length - added) }
}

/** União da cesta do aparelho com a da conta (a mais recente primeiro perde só duplicados). */
export function mergeTripCarts(local: TripCartItem[], remote: TripCartItem[]): TripCartItem[] {
  return sanitizeTripItems([...remote, ...local])
}

/**
 * Tamanho máximo da linha de um item no pedido. O recebimento público
 * (`submit-agency-site-request`) aceita este mesmo teto nas linhas `item_N`.
 */
export const TRIP_CART_ITEM_LINE_MAX = 1000

function tripItemLine(item: Pick<TripCartItem, 'service_key' | 'title' | 'summary'>): string {
  const label = TRIP_CART_SERVICE_LABELS[item.service_key] ?? item.title
  const head = item.title && item.title !== label ? `${label} — ${item.title}` : label
  return [head, item.summary].filter(Boolean).join(': ')
}

/** O item cabe inteiro na linha do pedido? Quem não cabe é recusado, nunca cortado. */
export function tripItemFits(item: Pick<TripCartItem, 'service_key' | 'title' | 'summary'>): boolean {
  return tripItemLine(item).length <= TRIP_CART_ITEM_LINE_MAX
}

export function describeTripItem(item: TripCartItem): string {
  return tripItemLine(item).slice(0, TRIP_CART_ITEM_LINE_MAX)
}

/**
 * Corpo do pedido único enviado pelo fluxo público existente
 * (`submit-agency-site-request`, serviço "pacotes"). Um item por linha, já
 * agrupado por tipo de serviço, para a agência ler no atendimento.
 */
export function buildTripCartPayload(items: TripCartItem[]) {
  const list = sanitizeTripItems(items)
  const ordered = [...list].sort((a, b) =>
    TRIP_CART_SERVICE_KEYS.indexOf(a.service_key as never) - TRIP_CART_SERVICE_KEYS.indexOf(b.service_key as never))
  const lines = ordered.map(describeTripItem)
  const details: Record<string, string> = {
    origem_pagina: 'Cesta Minha Viagem',
    total_itens: String(lines.length),
  }
  lines.forEach((line, i) => { details[`item_${i + 1}`] = line })
  const destinations = [...new Set(ordered.map((i) => i.destination).filter(Boolean) as string[])]
  return {
    service_key: 'pacotes',
    service_label: `Minha viagem (${lines.length} ${lines.length === 1 ? 'item' : 'itens'})`,
    destination: destinations.slice(0, 3).join(' · ').slice(0, 300),
    summary: ['Cotação completa pela cesta Minha Viagem', ...lines.map((l, i) => `${i + 1}. ${l}`)].join(' | ').slice(0, 2000),
    details,
  }
}

/** Itens de uma solicitação já enviada, lidos das linhas `item_N`. */
export function tripItemsFromDetails(details: unknown): string[] {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return []
  return Object.entries(details as Record<string, unknown>)
    .filter(([k, v]) => /^item_\d+$/.test(k) && typeof v === 'string')
    .sort((a, b) => Number(a[0].slice(5)) - Number(b[0].slice(5)))
    .map(([, v]) => String(v).slice(0, TRIP_CART_ITEM_LINE_MAX))
    .slice(0, TRIP_CART_MAX_ITEMS)
}

/**
 * Agrupa as linhas `item_N` de um pedido por tipo de serviço, na ordem em que
 * chegaram, para o atendimento da agência ler um bloco por tipo.
 */
export function groupTripItemLines(lines: string[]): { label: string; items: string[] }[] {
  const labels = Object.values(TRIP_CART_SERVICE_LABELS)
  const groups: { label: string; items: string[] }[] = []
  for (const raw of lines) {
    const line = String(raw ?? '').trim()
    if (!line) continue
    const label = labels.find((l) => line === l || line.startsWith(`${l}: `) || line.startsWith(`${l} — `)) ?? 'Outros'
    const rest = label === 'Outros' ? line : line.slice(label.length).replace(/^(: | — )/, '').trim()
    let group = groups.find((g) => g.label === label)
    if (!group) { group = { label, items: [] }; groups.push(group) }
    group.items.push(rest || label)
  }
  return groups
}

/**
 * Etapa mostrada ao cliente em "Minhas solicitações". "Orçamento disponível"
 * só vale com o orçamento publicado pela agência; rascunho segue "em análise".
 */
export function clientRequestStage(status: unknown, hasQuote: boolean, quotePublished: boolean): 'sent' | 'reviewing' | 'quoted' {
  if (hasQuote && quotePublished) return 'quoted'
  return hasQuote || status !== 'novo' ? 'reviewing' : 'sent'
}

// Derive item details server-side. Contact and customer identity are never
// accepted from a browser that is submitting as an authenticated account.
export function buildAuthenticatedTripCartPayload(body: Record<string, unknown>) {
  if (body.consent !== true) return { ok: false, error: 'É necessário aceitar o uso dos seus dados para contato.' } as const
  const items = sanitizeTripItems(body.items)
  if (!items.length || items.some((item) => !tripItemFits(item))) {
    return { ok: false, error: 'Confira os itens da sua cesta antes de enviar.' } as const
  }
  const key = typeof body.idempotency_key === 'string' ? body.idempotency_key : ''
  if (!/^[a-z0-9-]{8,80}:[a-z0-9]{5,20}$/i.test(key)) {
    return { ok: false, error: 'Não foi possível validar este pedido. Tente novamente.' } as const
  }
  return { ok: true, value: {
    ...buildTripCartPayload(items),
    notes: text(body.notes, 2000),
    idempotency_key: key,
  } } as const
}
