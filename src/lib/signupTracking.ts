import { canTrack, onConsentChange, applySignals } from '@/lib/consent';

export const SIGNUP_GTM_ID = 'GTM-5LBKQWFT';
const SCRIPT_ID = 'ads-signup-gtm';
type TrackingWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

export function isSignupTrackingHost(host: string): boolean {
  return ['app.agentesdesonhos.com.br', 'agentedesonhoproject.lovable.app',
    'id-preview--dd6dbb29-4840-49e0-a65f-51c17806d3f9.lovable.app', 'localhost', '127.0.0.1'].includes(host);
}

/** One installation per mounted signup, no form values or personal identifiers. */
export function startSignupTracking(): () => void {
  let disposed = false;
  let generation = 0;
  const w = window as TrackingWindow;
  w.dataLayer ??= [];
  w.gtag ??= (...args: unknown[]) => { w.dataLayer!.push(args); };
  w.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  let initialized = false;
  const sync = async () => {
    const current = ++generation;
    const [analytics, advertising] = await Promise.all([canTrack('analytics'), canTrack('advertising')]);
    if (disposed || current !== generation) return;
    applySignals('analytics', analytics ? 'granted' : 'denied');
    applySignals('advertising', advertising ? 'granted' : 'denied');
    // A container may contain both kinds of tags. Hold the entire container unless both allow sending.
    if (!analytics || !advertising) {
      document.getElementById(SCRIPT_ID)?.remove();
      if (initialized) {
        initialized = false;
        // Removing a loader cannot undo third-party timers/listeners. Start a clean document on withdrawal.
        window.location.reload();
      }
      return;
    }
    if (document.getElementById(SCRIPT_ID) || initialized) return;
    initialized = true;
    w.gtag!('js', new Date());
    w.dataLayer!.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${SIGNUP_GTM_ID}`;
    document.head.appendChild(script);
  };
  const unsubscribe = onConsentChange(() => { void sync(); });
  void sync();
  return () => {
    disposed = true;
    unsubscribe();
    applySignals('analytics', 'denied');
    applySignals('advertising', 'denied');
    document.getElementById(SCRIPT_ID)?.remove();
    if (initialized) {
      initialized = false;
      const target = new URL(window.location.href);
      if (target.pathname === '/auth') target.searchParams.delete('signup');
      // Keep third-party container code out of login and authenticated SPA screens.
      window.location.replace(target.href);
    }
  };
}
