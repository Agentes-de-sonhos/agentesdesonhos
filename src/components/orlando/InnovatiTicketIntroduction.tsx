const PORTRAIT = "/innovati-travel/jussara.webp";

export function InnovatiTicketIntroduction({ className = "" }: { className?: string }) {
  return (
    <section className={`flex flex-col items-center gap-6 rounded-xl bg-card p-6 shadow-sm sm:flex-row md:p-8 ${className}`}
      aria-label="Atendimento de ingressos da Innovati">
      <span className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full md:h-32 md:w-32">
        <img src={PORTRAIT} alt="Jussara, fundadora da Innovati Travel" width={128} height={128}
          loading="lazy" decoding="async" className="absolute inset-0 h-full w-full rotate-90 object-cover" />
      </span>
      <div className="min-w-0 text-center sm:text-left">
        <p className="text-sm font-semibold text-primary">Oi, eu sou a Jussara.</p>
        <h2 className="mt-1 text-balance text-3xl font-semibold leading-tight md:text-4xl">Vamos encontrar o seu ingresso?</h2>
        <p className="mt-3 text-pretty leading-7 text-muted-foreground">Conte quais parques você quer conhecer.</p>
      </div>
    </section>
  );
}
