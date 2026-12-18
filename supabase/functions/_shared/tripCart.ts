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
      summary: text(e.summary, 600),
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

export function describeTripItem(item: TripCartItem): string {
  const label = TRIP_CART_SERVICE_LABELS[item.service_key] ?? item.title
  const head = item.title && item.title !== label ? `${label} — ${item.title}` : label
  return [head, item.summary].filter(Boolean).join(': ').slice(0, 400)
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
    .map(([, v]) => String(v).slice(0, 400))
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
