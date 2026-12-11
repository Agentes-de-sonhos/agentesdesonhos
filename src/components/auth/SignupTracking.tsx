import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { readChoice, needsAnswer, saveChoices, onConsentChange } from '@/lib/consent';
import { isSignupTrackingHost, startSignupTracking } from '@/lib/signupTracking';

export function SignupTracking({ policy = false }: { policy?: boolean }) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  const allowedHost = isSignupTrackingHost(window.location.hostname);
  useEffect(() => {
    if (!allowedHost) return;
    let alive = true;
    const stop = policy ? () => {} : startSignupTracking();
    const refresh = () => {
      setAnalytics(readChoice('analytics') === 'granted');
      setAdvertising(readChoice('advertising') === 'granted');
      void needsAnswer(['analytics', 'advertising']).then(required => {
        if (alive && required) setOpen(true);
      });
    };
    refresh();
    const unsubscribe = onConsentChange(refresh);
    return () => { alive = false; stop(); unsubscribe(); };
  }, [allowedHost, policy]);
  if (!allowedHost) return null;
  const save = (a: boolean, ad: boolean) => {
    saveChoices({ analytics: a ? 'granted' : 'denied', advertising: ad ? 'granted' : 'denied' });
    try {
      localStorage.setItem('ads_signup_consent_notice', JSON.stringify({ version: 'signup-gtm-v1', at: Date.now(), analytics: a, advertising: ad, notice: 'Análise Lovable/Google; publicidade Google; visitas, ações e dados técnicos; sem campos do cadastro.' }));
    } catch { /* The consent module retains the choice in memory if storage is unavailable. */ }
    setOpen(false);
  };
  const Title = policy ? "h2" : DialogTitle;
  const Description = policy ? "p" : DialogDescription;
  const contents = <>
    <Title>Privacidade e cookies</Title>
    <Description>
      Contamos visitas sem identificar você. Com sua autorização, medimos cliques e outras ações e usamos cookies de publicidade.
      Isso ajuda a melhorar a plataforma e medir nossa publicidade. <a className="underline" href="/politicasdeprivacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a>.
    </Description>
    {settings && <div className="space-y-4 text-sm">
      <p>Necessários: sempre ativos para o funcionamento da plataforma.</p>
      {gpc && <p>O sinal de privacidade do seu navegador está ativo. As opções de medição estão desativadas.</p>}
      <label className="flex items-center justify-between gap-4">Análise, fornecida por Lovable e Google<Switch aria-label="Permitir análise" checked={analytics} disabled={gpc} onCheckedChange={setAnalytics} /></label>
      <label className="flex items-center justify-between gap-4">Publicidade, fornecida pelo Google<Switch aria-label="Permitir publicidade" checked={advertising} disabled={gpc} onCheckedChange={setAdvertising} /></label>
      <Button className="w-full" onClick={() => save(analytics && !gpc, advertising && !gpc)}>Salvar preferências</Button>
    </div>}
    <div className="grid grid-cols-2 gap-3">
      <Button variant="outline" onClick={() => save(false, false)}>Rejeitar todos</Button>
      <Button variant="outline" onClick={() => save(!gpc, !gpc)}>Aceitar todos</Button>
    </div>
    <Button variant="ghost" onClick={() => setSettings(true)}>Configurações de cookies</Button>
  </>;
  return <>
    <Button variant="link" size="sm" onClick={() => { setSettings(true); setOpen(true); }}>Configurações de cookies</Button>
    {policy ? open && <section className="my-6 grid gap-4 rounded-xl border bg-background p-6" aria-label="Privacidade e cookies">{contents}</section> :
      <Dialog open={open}><DialogContent hideClose className="max-w-lg max-h-[90dvh] overflow-y-auto" onEscapeKeyDown={e => e.preventDefault()} onPointerDownOutside={e => e.preventDefault()}><>{contents}</></DialogContent></Dialog>}
  </>;
}
