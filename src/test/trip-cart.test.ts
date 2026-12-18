/** Regras da cesta "Minha Viagem": limite, isolamento por site e pedido único. */
import { describe, it, expect, beforeEach } from 'vitest'
import {
  TRIP_CART_MAX_ITEMS, addTripItems, buildTripCartPayload, mergeTripCarts, readTripCart,
  sanitizeTripItems, tripCartEnabled, tripCartStorageKey, tripItemsFromDetails, writeTripCart,
  clientRequestStage, groupTripItemLines, tripItemFromRequest,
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

  it('transforma o pedido de uma página em item da cesta, sem contato nem preço', () => {
    const flight = tripItemFromRequest({
      service_key: 'aereo', service_label: 'Cotação de voo + hotel', destination: 'Dubai',
      summary: 'Guarulhos (GRU) → Dubai · 2 adulto(s)', lead_name: 'Renato', lead_phone: '11999990000', consent: true,
    } as never)
    expect(flight).toMatchObject({ service_key: 'aereo', title: 'Cotação de voo + hotel', destination: 'Dubai' })
    expect(JSON.stringify(flight)).not.toMatch(/Renato|11999990000|consent|price|valor/i)

    // Circuitos chegam como "pacotes"; serviço fora da lista também vira pacote.
    expect(tripItemFromRequest({ service_key: 'visto', service_label: 'Circuito — Itália', summary: 'Saída: 2027-05-10 · Origem: Site / Roteiro / Saídas garantidas' }))
      .toMatchObject({ service_key: 'pacotes', summary: 'Saída: 2027-05-10' })
    expect(tripItemFromRequest({ service_key: 'hospedagem', service_label: 'Hospedagem', summary: 'Serviços solicitados: Hospedagem | Resort: Iberostar | Período: 01/05/2027 a 08/05/2027' })?.summary)
      .toBe('Resort: Iberostar | Período: 01/05/2027 a 08/05/2027')
    expect(tripItemFromRequest({ service_key: 'aereo', service_label: '' })).toBeNull()
  })

  it('separa os itens do pedido por tipo para o atendimento da agência', () => {
    const payload = buildTripCartPayload([
      item(1, { summary: 'Hotel A' }),
      item(2, { service_key: 'aereo', title: 'Cotação de voo + hotel', summary: 'GRU → DXB' }),
      item(3, { summary: 'Hotel B' }),
      item(4, { service_key: 'ingressos', title: 'Ingressos', summary: 'Orlando | 4 dias' }),
    ])
    expect(groupTripItemLines(tripItemsFromDetails(payload.details))).toEqual([
      { label: 'Passagem aérea', items: ['Cotação de voo + hotel: GRU → DXB'] },
      { label: 'Hospedagem', items: ['Hotel A', 'Hotel B'] },
      { label: 'Ingressos', items: ['Orlando | 4 dias'] },
    ])
    expect(groupTripItemLines(['Texto livre antigo'])).toEqual([{ label: 'Outros', items: ['Texto livre antigo'] }])
  })

  it('só mostra "Orçamento disponível" ao cliente depois que a agência publica', () => {
    expect(clientRequestStage('novo', false, false)).toBe('sent')
    expect(clientRequestStage('em_atendimento', false, false)).toBe('reviewing')
    // Orçamento criado mas ainda em rascunho: o cliente continua vendo "em análise".
    expect(clientRequestStage('novo', true, false)).toBe('reviewing')
    expect(clientRequestStage('novo', true, true)).toBe('quoted')
    expect(clientRequestStage('novo', false, true)).toBe('sent')
  })
})

describe('preservação de respostas na cesta', () => {
  it('leva idades e atividade do seguro até o pedido final', () => {
    const entry = tripItemFromRequest({ service_key: 'seguro', service_label: 'Seguro viagem', summary: 'Portugal • 2 viajantes • Esportes', details: { idades: '35, 32', atividade: 'esqui' } })!;
    expect(entry).not.toBeNull();
    expect(buildTripCartPayload([entry]).details.item_1).toContain('idades: 35, 32');
    expect(buildTripCartPayload([entry]).details.item_1).toContain('atividade: esqui');
  });
  it('leva cadeirinha, condutor, fronteiras e observações da locação', () => {
    const entry = tripItemFromRequest({ service_key: 'carro', service_label: 'Locação de carro', summary: 'Retirada Porto', details: { cadeirinha: 'Sim', condutor_adicional: 'Sim', travessia_fronteiras: 'Espanha' }, notes: 'Duas cadeirinhas' })!;
    expect(buildTripCartPayload([entry]).details.item_1).toContain('cadeirinha: Sim');
    expect(buildTripCartPayload([entry]).details.item_1).toContain('condutor adicional: Sim');
    expect(buildTripCartPayload([entry]).details.item_1).toContain('Espanha');
    expect(buildTripCartPayload([entry]).details.item_1).toContain('Duas cadeirinhas');
  });
  it('recusa detalhes que seriam cortados pelo limite atual em vez de perder respostas', () => {
    expect(tripItemFromRequest({service_key: 'ingressos', service_label: 'Ingressos', summary: 'a'.repeat(395)})).toBeNull();
  });
});
