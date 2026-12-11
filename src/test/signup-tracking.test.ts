import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { isSignupTrackingHost, startSignupTracking, SIGNUP_GTM_ID } from '@/lib/signupTracking';
import { saveChoices } from '@/lib/consent';
const settle = async () => { await new Promise(resolve => setTimeout(resolve, 0)); };
beforeEach(() => { localStorage.clear(); document.head.querySelector('#ads-signup-gtm')?.remove(); delete (window as any).gtag; (window as any).dataLayer = []; });
afterEach(() => { delete (navigator as any).globalPrivacyControl; vi.restoreAllMocks(); vi.unstubAllGlobals(); });
describe('Tag Manager do cadastro', () => {
  it('aceita somente os hosts da plataforma, não agências', () => {
    expect(isSignupTrackingHost('app.agentesdesonhos.com.br')).toBe(true);
    expect(isSignupTrackingHost('www.kaributurismo.com.br')).toBe(false);
    expect(isSignupTrackingHost('app.agentesdesonhos.com.br.evil.test')).toBe(false);
  });
  it('não instala com recusa de publicidade, mesmo com análise aceita', async () => {
    saveChoices({ analytics: 'granted', advertising: 'denied' });
    const stop = startSignupTracking(); await settle();
    expect(document.getElementById('ads-signup-gtm')).toBeNull(); stop();
  });
  it('não instala com análise recusada, mesmo com publicidade aceita', async () => {
    saveChoices({ analytics: 'denied', advertising: 'granted' });
    const stop = startSignupTracking(); await settle();
    expect(document.getElementById('ads-signup-gtm')).toBeNull(); stop();
  });
  it('instala uma vez após aceitar e remove o carregador ao sair', async () => {
    saveChoices({ analytics: 'granted', advertising: 'granted' });
    const stop = startSignupTracking(); await settle();
    saveChoices({ analytics: 'granted', advertising: 'granted' }); await settle();
    expect(document.querySelectorAll('#ads-signup-gtm')).toHaveLength(1);
    expect((document.getElementById('ads-signup-gtm') as HTMLScriptElement).src).toBe(`https://www.googletagmanager.com/gtm.js?id=${SIGNUP_GTM_ID}`);
    expect((window as any).dataLayer.filter((x: any) => x[0] === 'js')).toHaveLength(1);
    stop(); expect(document.getElementById('ads-signup-gtm')).toBeNull();
  });
  it('sinal de privacidade prevalece sobre aceite armazenado', async () => {
    saveChoices({ analytics: 'granted', advertising: 'granted' });
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, get: () => true });
    const stop = startSignupTracking(); await settle(); expect(document.getElementById('ads-signup-gtm')).toBeNull(); stop();
  });
});

describe('Permissão regional sem resposta', () => {
  beforeEach(() => { vi.resetModules(); vi.stubGlobal("AbortSignal", { timeout: () => undefined }); });
  it('bloqueia a tag em região que exige consentimento', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: async () => `h=${location.hostname}\nloc=GB\n` }));
    const { canTrack } = await import('@/lib/consent');
    expect(await canTrack('advertising')).toBe(false);
    vi.unstubAllGlobals();
  });
  it('libera no Brasil sem recusa', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: async () => `h=${location.hostname}\nloc=BR\n` }));
    const { canTrack } = await import('@/lib/consent');
    expect(await canTrack('advertising')).toBe(true);
    vi.unstubAllGlobals();
  });
  it('não libera quando não é possível confirmar a localização', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('unavailable')));
    const { canTrack } = await import('@/lib/consent');
    expect(await canTrack('advertising')).toBe(false);
    vi.unstubAllGlobals();
  });
});
