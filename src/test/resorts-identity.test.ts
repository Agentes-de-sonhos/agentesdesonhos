import { describe, it, expect } from 'vitest';
import { getResortPage } from '@/components/hotel-page/resortsCatalog';
import { BRAZIL_RESORTS } from '@/components/resorts-brasil/resortsData';

describe('shared resort identities', () => {
  it('keeps Clara Ibiúna content separate from Dourado', () => {
    const p = getResortPage('clara-resorts')!;
    expect(p.name).toContain('Ibiúna');
    expect(p.city).toContain('Ibiúna');
    expect(JSON.stringify(p.description)).not.toMatch(/Dourado|Vila do Lago/);
    expect(JSON.stringify(p.description)).toContain('Itupararanga');
  });
  it('does not assign Curitiba photos or reviews to Mabu Thermas', () => {
    const p = getResortPage('mabu-hoteis-resorts')!;
    expect(p.name).toBe('Mabu Thermas Grand Resort');
    expect(p.city).toBe('Foz do Iguaçu');
    expect(p.google).toBeUndefined();
    expect(p.photos.length).toBeGreaterThan(0);
    expect(p.photos.every(x => x.url.startsWith('/resorts/mabu-thermas/'))).toBe(true);
    expect(p.location?.mapsUrl).toContain('Thermas');
  });
  it('resolves every historical catalog slug without duplicates', () => {
    expect(new Set(BRAZIL_RESORTS.map(r => r.slug)).size).toBe(BRAZIL_RESORTS.length);
    for (const r of BRAZIL_RESORTS) expect(getResortPage(r.slug),r.slug).not.toBeNull();
  });
  it('qualifies complex descriptions with the actual unit', () => {
    expect(getResortPage('rio-quente-resorts')?.description[0]).toContain('Hotel Pousada');
    expect(getResortPage('costa-do-sauipe-resorts')?.description[0]).toContain('Terra Resort');
  });
});

describe('Carmel resorts', () => {
  it.each(['carmel-taiba', 'carmel-cumbuco', 'carmel-charme'])('%s uses only official Carmel photos, 10+ images, in Ceará', (slug) => {
    const p = getResortPage(slug);
    if (!p) throw new Error(`Missing resort: ${slug}`);
    expect(p.state).toBe('Ceará');
    expect(p.photos.length).toBeGreaterThanOrEqual(10);
    expect(p.photos.every(x => x.url.startsWith(`/resorts/${slug}/`))).toBe(true);
    expect(p.google?.reviews).toHaveLength(5);
    expect(p.description.length).toBe(3);
  });
  it.each([
    ['carmel-taiba', 'ChIJ9feoAD_dwAcRbJSMwVbZd7c', 4.6, 791],
    ['carmel-cumbuco', 'ChIJNxhYL43LwAcRpMygOWfr7XE', 4.7, 3567],
    ['carmel-charme', 'ChIJKeJLTv9gxwcRIS31GOoEkSA', 4.8, 1337],
  ] as const)('%s shows the verified Google identity without importing guest photos', (slug, placeId, rating, total) => {
    const g = getResortPage(slug)?.google;
    expect(g?.rating).toBe(rating);
    expect(g?.totalReviews).toBe(total);
    expect(g?.reviewsUrl).toContain(placeId);
    expect(g?.reviews?.every(r => r.author.length > 0 && r.text.length > 0 && r.authorUrl?.startsWith('https://'))).toBe(true);
    expect(g?.verifiedAt).toBe('2026-12-02');
  });
});
