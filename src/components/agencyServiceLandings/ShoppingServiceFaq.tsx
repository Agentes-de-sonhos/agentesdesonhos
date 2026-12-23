import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AgencyFaqContact } from "@/components/whitelabel/AgencyFaqContact";
import { resolveFaqDestination } from "@/lib/agencyFaqContact";
import type { AgencyDomainInfo } from "@/lib/agencyDomains";
import { resolveSiteProfile } from "@/lib/agencySiteProfile";
import { resolveSiteContacts } from "@/lib/agencySiteContacts";
import { siteContainer } from "@/lib/agencySiteTheme";

export function ShoppingServiceFaq({ hostname, info, questions, topic, preview, agencyName = "Shopping Viagens" }: {
  hostname: string;
  info?: AgencyDomainInfo;
  questions: ReadonlyArray<readonly [string, string]>;
  topic: "locação de carro" | "seguro viagem" | "cruzeiros";
  preview: boolean;
  agencyName?: string;
}) {
  const profile = resolveSiteProfile(hostname);
  const contacts = resolveSiteContacts(hostname);
  const destination = resolveFaqDestination({
    phone: profile.footer?.whatsapp ?? contacts.phone ?? info?.phone,
    contactUrl: profile.whatsappChannels?.contact,
    email: profile.footer?.email ?? contacts.email,
    whatsappHidden: profile.hideFaqWhatsapp,
  });

  return <section id="faq" aria-labelledby="service-faq-title" className="bg-white">
    <div className={`${siteContainer(true)} grid gap-10 py-14 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16 md:py-24`}>
      <div className="md:sticky md:top-28 md:self-start">
        <p className="wl-kicker si-kicker text-[11px] font-bold uppercase tracking-[0.18em]">Antes de solicitar</p>
        <h2 id="service-faq-title" className="mt-4 text-3xl font-semibold leading-tight text-foreground md:text-[2.6rem]">Dúvidas frequentes</h2>
        <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">Veja as respostas sobre {topic}. Se a sua dúvida não estiver aqui, fale com a equipe da {agencyName}.</p>
      </div>
      <div>
        <Accordion type="single" collapsible className="w-full border-t border-border/70">
          {questions.map(([question, answer], index) => <AccordionItem key={question} value={`faq-${index}`} className="border-b border-border/70">
            <AccordionTrigger className="py-6 text-left text-[17px] font-semibold leading-snug text-foreground hover:no-underline md:text-lg">{question}</AccordionTrigger>
            <AccordionContent className="pb-7 pr-6 text-[15px] leading-relaxed text-muted-foreground">{answer}</AccordionContent>
          </AccordionItem>)}
        </Accordion>
        {(destination || preview) && <AgencyFaqContact destination={destination} agencyName={agencyName} buttonClassName="service-faq-send" topic={topic} preview={preview} compact />}
      </div>
    </div>
  </section>;
}
