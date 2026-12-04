import { SEO } from "@/components/seo/SEO";

const media = "/bagagem-na-mao/guiamento-disney";
const body = "space-y-4 text-[1.0625rem] leading-8 text-foreground/85";
const section = "mx-auto max-w-4xl px-5 py-10 sm:px-8 md:py-14";
const heading = "mb-5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl";
const signature = <img src={`${media}/logo-bagagem.webp`} alt="Bagagem na Mão. Um jeito novo de viajar" width={384} height={302} className="ml-auto mt-8 h-16 w-auto object-contain" loading="lazy" />;

export default function BagagemDisneyGuidingPage() {
  return (
    <article className="bg-background text-foreground">
      <SEO title="Guiamento Remoto | Parques Disney" description="Guiamento remoto nos parques Disney. Planejamento Disney." />
      <header className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-7 px-5 pb-8 pt-9 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:gap-10 md:py-14">
        <div>
          <img src={`${media}/logo-bagagem.webp`} alt="Bagagem na Mão. Um jeito novo de viajar" width={384} height={302} className="mb-6 h-[72px] w-auto object-contain" />
          <h1 className="text-4xl font-semibold leading-[1.03] tracking-tight sm:text-5xl lg:text-6xl">GUIAMENTO<br />REMOTO</h1>
          <p className="mt-4 inline-block rounded-full bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold tracking-wider text-[#103536] sm:text-sm">PARQUES DISNEY</p>
          <p className="mt-6 border-l-2 border-[var(--brand-primary)] pl-3 text-sm font-medium tracking-wide">PLANEJAMENTO DISNEY</p>
        </div>
        <img src={`${media}/capa.webp`} alt="Estátua de Walt Disney e Mickey diante do Castelo da Cinderela" width={1021} height={680} fetchPriority="high" className="aspect-[3/2] w-full rounded-2xl object-cover" />
      </header>

      <div className="border-y border-border bg-muted/35">
        <div className={section}>
          <section aria-labelledby="o-que-e">
            <h2 id="o-que-e" className={heading}>O QUE É O GUIAMENTO REMOTO?</h2>
            <div className={body}>
              <p>É um serviço de acompanhamento do grupo, através do WhatsApp, otimizando os tempos de fila das atrações, se utilizando das filas rápidas (lightning lanes) e normais (standby) e de acordo com as preferências e individualidades de cada grupo.</p>
              <p>Basicamente eu cuidarei de todo seu planejamento diário e sua única preocupação será se divertir e aproveitar o tempo junto com seu grupo só seguindo as indicações através do WhatsApp. A parte difícil e trabalhosa fica por minha conta.</p>
              <p className="italic">Não se trata apenas do agendamento das atrações através do uso dos Lightning Lane Passes e sim de um parqueamento otimizado, atração por atração em tempo real, visando o melhor aproveitamento do seu dia e levando em consideração suas preferências de horários, atrações, alimentação, personagens, desfiles, shows, etc.</p>
            </div>
          </section>
          <section aria-labelledby="como" className="mt-9 border-t border-border pt-8">
            <h2 id="como" className={heading}>E COMO ISSO É FEITO?</h2>
            <div className={body}>
              <p>Após o preenchimento de um questionário, antecipadamente, eu conseguirei traçar um pré-roteiro e uma estratégia para o seu grupo.</p>
              <p>No dia agendado nós faremos a compra do Multi Pass e do Single Pass (opcionais e de acordo com a disponibilidade) e já agendaremos as 3 primeiras atrações.</p>
              <p>A partir daí a mágica acontece e cada agendamento vai sendo feito de acordo com as regras e disponibilidades do Multi Pass.</p>
              <p>Os agendamentos e todo o itinerário vão sendo entregues em tempo real pelo WhatsApp junto com explicações via texto e áudio e mapa do caminho a seguir.</p>
              <p className="italic">Você define qual será o seu horário de chegada ao parque e até que horas pretende se divertir. Eu estarei com você do começo ao fim.</p>
            </div>
          </section>
          {signature}
        </div>
      </div>

      <section aria-labelledby="investimento" className={section}>
        <h2 id="investimento" className={heading}>INVESTIMENTO E RESERVA</h2>
        <div className={body}>
          <div className="space-y-3 rounded-2xl border border-border bg-card p-5 sm:p-7">
            <p><strong>Grupos de até 5 pessoas na mesma conta do My Disney Experience: R$1.200 por dia.</strong></p>
            <p><strong>Grupos entre 6 e 8 pessoas:</strong> adicional de R$ 50 por pessoa por dia</p>
            <p>Cada conta do My Disney Experience é considerada um grupo diferente.</p>
            <p><strong>Forma de Pagamento:</strong> em real ou dólar convertido no câmbio Nomad do dia</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>R$ 200 antecipadamente por data agendada (não-reembolsável)</li>
              <li>saldo com 15 dias de antecedência da primeira data agendada para guiamento, após essa data não há mais reembolso</li>
            </ul>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <section className="rounded-2xl border border-border p-5 sm:p-6">
              <h3 className="font-semibold">Inclui:</h3>
              <ul className="mt-3 list-disc space-y-1 pl-6">
                <li>guiamento remoto através do WhatsApp;</li>
                <li>agendamento das atrações de acordo com a disponibilidade e perfil do grupo;</li>
                <li>reserva antecipada de restaurantes (mediante disponibilidade);</li>
                <li>indicações de atrações que não precisam de agendamento, assim como fotos com personagens, desfiles e shows;</li>
                <li>indicação de opções de alimentação e snacks.</li>
              </ul>
            </section>
            <section className="rounded-2xl border border-border p-5 sm:p-6">
              <h3 className="font-semibold">O que não inclui:</h3>
              <ul className="mt-3 list-disc pl-6"><li>valor da compra do Multi Pass e Single Pass (quando solicitadas). Essa compra será feita no app com o seu cartão crédito cadastrado.</li></ul>
            </section>
          </div>
          <p className="border-l-2 border-[var(--brand-primary)] pl-4">Atualmente os valores do Multi Pass e Single Pass são dinâmicos e alteram de acordo com o parque e com a lotação dos mesmos. Multi Pass: costuma variar entre US$ 15 e US$ 39 por pessoa e por dia. Single Pass: costuma variar entre US$ 11 e US$ 29 por pessoa e por atração.</p>
        </div>
        {signature}
      </section>

      <div className="border-y border-border bg-muted/35">
        <div className={section}>
          <img src={`${media}/lightning-lane.webp`} alt="LIGHTNING LANE" width={1000} height={261} className="mb-8 w-full rounded-xl" loading="lazy" />
          <section aria-labelledby="regras">
            <h2 id="regras" className={heading}>ALGUMAS REGRAS IMPORTANTES</h2>
            <p className={body}>não é possível agendar duas vezes a mesma atração; nossos agendamentos são feitos sempre para o próximo horário disponível e depois tentamos otimizar esses horários, sempre de acordo com disponibilidades do próprio sistema; atrações muito concorridas podem esgotar rápido; só poderemos fazer um novo agendamento após utilização de um dos agendamentos feitos e assim por diante.</p>
          </section>
          <section aria-labelledby="dicas" className="mt-8 border-t border-border pt-8">
            <h2 id="dicas" className={heading}>DICAS PARA MELHOR APROVEITAMENTO</h2>
            <p className={body}>quanto mais cedo seu grupo chegar maior será seu aproveitamento diário; quanto maior o seu grupo menor a probabilidade de conseguir bons agendamentos; para que nosso dia de guiamento remoto seja eficiente é muito importante mantermos uma comunicação ativa no WhatsApp. Será necessário que avise a hora que chegar ao parque, a hora que entrar em uma fila e a hora que sair dela, e assim por diante, dessa forma poderei prosseguir com novos agendamentos e orientações dos próximos passos;</p>
            <p className="mt-6 text-lg font-medium italic leading-relaxed">Quero que seu dia seja mágico e que seu aproveitamento do dia seja eficiente, que sua única preocupação seja se divertir e criar memórias únicas!</p>
          </section>
          <img src={`${media}/abc-orlando.webp`} alt="ABC de Orlando" width={296} height={243} className="ml-auto mt-8 h-16 w-auto object-contain" loading="lazy" />
        </div>
      </div>

      <section className={section}>
        <div className="grid items-center gap-6 rounded-2xl border border-border bg-[var(--brand-primary)] p-5 text-[#103536] sm:grid-cols-[1fr_1.25fr] sm:gap-9 sm:p-8">
          <img src={`${media}/encerramento.webp`} alt="Estátua de Walt Disney e Mickey com o Castelo da Cinderela ao fundo" width={510} height={680} className="mx-auto h-auto w-full max-w-[290px] rounded-xl" loading="lazy" />
          <div className="text-center">
            <p className="text-lg font-semibold leading-relaxed sm:text-xl">VIAJAR TRAZ CONHECIMENTO,<br />AQUECE A ALMA,<br />DESCANSA A MENTE E<br />CONSTRÓI MEMÓRIAS FELIZES.<br />DESFRUTE DESSES MOMENTOS<br />E APROVEITE TODA MAGIA!</p>
            <p className="mt-5">Obrigada pela preferência</p>
            <img src={`${media}/logo-bagagem.webp`} alt="Bagagem na Mão. Um jeito novo de viajar" width={384} height={302} className="mx-auto mt-5 h-16 w-auto rounded-md bg-white object-contain" loading="lazy" />
          </div>
        </div>
      </section>
    </article>
  );
}
