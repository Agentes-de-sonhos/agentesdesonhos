/** Regras da cesta "Minha Viagem": limite, isolamento por site e pedido único. */
import { describe, it, expect, beforeEach } from 'vitest'
import {
  TRIP_CART_MAX_ITEMS, addTripItems, buildTripCartPayload, mergeTripCarts, readTripCart,
  sanitizeTripItems, tripCartEnabled, tripCartStorageKey, tripItemsFromDetails, writeTripCart,
  type TripCartItem,
} from '@/lib/tripCart'

const item = (n: number, over: Partial<TripCartItem> = {}): TripCartItem => ({
  id: `item-${String(n).padStart(4, '0')}`, service_key: 'hospedagem', title: 'Hospedagem',
  summary: `Hotel ${n} | 7 noites | 2 adultos`, destination: 'Orlando', added_at: '2026-12-18T12:00:00.000Z', ...over,
})

describe('cesta Minha Viagem', () => {
  beforeEach(() => window.localStorage.clear())

  it('só está liberada no site piloto (Karibu)', () => {
    expect(tripCartEnabled('kaributurismo.com.br')).toBe(true)
    expect(tripCartEnabled('www.kaributurismo.com.br')).toBe(true)
    expect(tripCartEnabled('destinoscomaju.com.br')).toBe(false)
    expect(tripCartEnabled('briefing-21-v1.preview.local')).toBe(false)
  })

  it('aceita no máximo 20 itens por solicitação', () => {
    const full = Array.from({ length: TRIP_CART_MAX_ITEMS }, (_, i) => item(i))
    expect(TRIP_CART_MAX_ITEMS).toBe(20)
    const result = addTripItems(full, [item(99)])
    expect(result.items).toHaveLength(20)
    expect(result.added).toBe(0)
    expect(result.rejected).toBe(1)
    expect(addTripItems([item(1)], [item(2), item(3)]).added).toBe(2)
  })

  it('descarta serviço desconhecido, item sem título e duplicados', () => {
    const clean = sanitizeTripItems([
      item(1), item(1), item(2, { service_key: 'visto' }), item(3, { title: '' }), null, 'x',
      item(4, { summary: '<b>2 adultos</b>' }),
    ])
    expect(clean.map((i) => i.id)).toEqual(['item-0001', 'item-0004'])
    expect(clean[1].summary).not.toMatch(/[<>]/)
  })

  it('une a cesta do aparelho com a da conta sem repetir itens', () => {
    expect(mergeTripCarts([item(1), item(2)], [item(2), item(3)]).map((i) => i.id).sort())
      .toEqual(['item-0001', 'item-0002', 'item-0003'])
  })

  it('monta UM pedido com todos os itens, agrupados por tipo e sem preço', () => {
    const payload = buildTripCartPayload([
      item(1, { service_key: 'ingressos', title: 'Ingressos', summary: '4 dias Disney', destination: 'Orlando' }),
      item(2, { service_key: 'aereo', title: 'Passagem aérea', summary: 'São Paulo ⇄ Orlando', destination: 'Orlando' }),
      item(3), item(4),
    ])
    expect(payload.service_key).toBe('pacotes')
    expect(payload.service_label).toBe('Minha viagem (4 itens)')
    expect(payload.destination).toBe('Orlando')
    expect(payload.details.total_itens).toBe('4')
    expect(payload.details.item_1).toMatch(/^Passagem aérea/)
    expect(payload.details.item_2).toMatch(/^Hospedagem/)
    expect(payload.details.item_4).toMatch(/^Ingressos/)
    expect(Object.keys(payload.details).every((k) => /^[a-z0-9_]{1,60}$/.test(k))).toBe(true)
    expect(JSON.stringify(payload)).not.toMatch(/R\$|preço|valor/i)
    expect(tripItemsFromDetails(payload.details)).toHaveLength(4)
  })

  it('guarda a cesta por site, sem misturar agências', () => {
    writeTripCart('www.kaributurismo.com.br', [item(1)])
    expect(readTripCart('kaributurismo.com.br')).toHaveLength(1)
    expect(readTripCart('destinoscomaju.com.br')).toHaveLength(0)
    expect(tripCartStorageKey('KaribuTurismo.com.br')).toBe('ads_trip_cart:kaributurismo.com.br')
    writeTripCart('kaributurismo.com.br', [])
    expect(window.localStorage.getItem(tripCartStorageKey('kaributurismo.com.br'))).toBeNull()
  })
})
