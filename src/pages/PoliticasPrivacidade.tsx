import { useNavigate } from "react-router-dom";
import logoAgentes from "@/assets/logo-agentes-de-sonhos.png";
import { Button } from "@/components/ui/button";
import { Footer } from "@/components/layout/Footer";
import { ArrowLeft } from "lucide-react";
import { SEO } from "@/components/seo/SEO";
import { SignupTracking } from "@/components/auth/SignupTracking";

export default function PoliticasPrivacidade() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SEO
        title="Política de Privacidade | Agentes de Sonhos"
        description="Política de privacidade da plataforma Agentes de Sonhos: como coletamos, usamos e protegemos seus dados."
        canonical="/politicasdeprivacidade"
      />
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-card/80 backdrop-blur-lg">
        <div className="container flex h-16 items-center justify-between">
          <img
            src={logoAgentes}
            alt="Agentes de Sonhos"
            className="h-9 cursor-pointer"
            onClick={() => navigate("/")}
          />
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>
              Entrar
            </Button>
            <Button size="sm" onClick={() => navigate("/auth?tab=signup")}>
              Cadastrar
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 py-12 md:py-20">
        <div className="container max-w-3xl space-y-8">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>

          <div className="space-y-2">
            <h1 className="text-3xl md:text-4xl font-display font-bold">Políticas de Privacidade</h1>
            <p className="text-muted-foreground">Última atualização: Dezembro de 2026</p>
          </div>

          <div className="prose prose-sm max-w-none space-y-8 text-foreground">
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">1. Dados Coletados</h2>
              <p>Coletamos e tratamos os seguintes dados pessoais:</p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li><strong className="text-foreground">Dados cadastrais:</strong> Nome completo, e-mail, CPF, telefone</li>
                <li><strong className="text-foreground">Dados profissionais:</strong> CRP (Conselho Regional de Turismo), especializações, histórico de mentorias</li>
                <li><strong className="text-foreground">Dados de uso:</strong> IP, logs de acesso, interações com a plataforma</li>
                <li><strong className="text-foreground">Conteúdo gerado:</strong> Roteiros, materiais de divulgação, posts na comunidade</li>
                <li><strong className="text-foreground">Dados de pagamento:</strong> Apenas metadados de transações (não armazenamos dados de cartão)</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">2. Finalidades do Tratamento</h2>
              <p>Seus dados são usados para:</p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>Fornecer acesso aos recursos da plataforma</li>
                <li>Personalizar recomendações de conteúdo</li>
                <li>Emitir certificados válidos</li>
                <li>Garantir segurança contra fraudes</li>
                <li>Enviar comunicações técnicas e de atualizações</li>
                <li>Gerar estatísticas agregadas para melhoria do serviço</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">3. Compartilhamento de Dados</h2>
              <p>Seus dados poderão ser compartilhados com:</p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li><strong className="text-foreground">Fornecedores de serviços:</strong> Hospedagem cloud, ferramentas de análise</li>
                <li><strong className="text-foreground">Autoridades competentes:</strong> Mediante requisição judicial válida</li>
                <li><strong className="text-foreground">Comunidade profissional:</strong> Apenas informações de perfil público escolhidas por você</li>
              </ul>
              <p className="font-medium">Nunca vendemos ou comercializamos dados pessoais.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">4. Direitos do Titular (LGPD)</h2>
              <p>Você pode através da plataforma:</p>
              <ul className="list-none pl-0 space-y-1 text-muted-foreground">
                <li>✅ Acessar todos dados coletados</li>
                <li>✅ Retificar informações desatualizadas</li>
                <li>✅ Revogar consentimentos</li>
                <li>✅ Excluir conta permanentemente</li>
                <li>✅ Baixar dados em formato portável</li>
              </ul>
              <p className="text-muted-foreground">Prazo máximo para atendimento: 15 dias úteis</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">5. Segurança de Dados</h2>
              <p>Utilizamos:</p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>Criptografia SSL/TLS 256-bit</li>
                <li>Armazenamento em servidores no Brasil</li>
                <li>Autenticação de dois fatores opcional</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">6. Retenção de Dados</h2>
              <p>Mantemos seus dados por:</p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>Período ativo da conta + 5 anos (obrigações legais)</li>
                <li>Materiais públicos: Até exclusão manual</li>
                <li>Logs de acesso: 6 meses</li>
              </ul>
            </section>

            <section className="space-y-4" id="google-calendar">
              <h2 className="text-xl font-semibold">7. Integração com o Google Calendar</h2>
              <p>
                A conexão com o Google Calendar é opcional, iniciada por você e pode ser desfeita a
                qualquer momento. Ela existe com uma única finalidade: enviar os compromissos que
                você escolher na Agenda da plataforma para uma agenda separada chamada "Agentes de
                Sonhos" no seu Google Calendar. Seus compromissos existentes no Google não são lidos
                nem importados.
              </p>

              <h3 className="text-base font-semibold">7.1 Permissão solicitada e por quê</h3>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>
                  <strong className="text-foreground">.../auth/calendar.app.created</strong> — criar a
                  agenda secundária "Agentes de Sonhos" e criar, atualizar e excluir somente os eventos
                  dessa agenda. Não dá acesso às suas outras agendas.
                </li>
              </ul>
              <p className="text-muted-foreground">
                Não solicitamos acesso a Gmail, Drive, Contatos, nem a qualquer outro escopo além do
                indicado acima.
              </p>

              <h3 className="text-base font-semibold">7.2 Dados acessados e armazenados</h3>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>Título, descrição, data, hora, fuso horário e local dos compromissos que você marcar para sincronizar (enviados pela plataforma ao Google)</li>
                <li>Identificadores técnicos do evento e do calendário, usados para evitar duplicidades</li>
                <li>Credenciais de acesso do Google, guardadas criptografadas (AES-256-GCM) e acessíveis somente pelos serviços internos de sincronização</li>
              </ul>

              <h3 className="text-base font-semibold">7.3 Uso limitado (Google API Services User Data Policy)</h3>
              <p>
                O uso e a transferência de informações recebidas das APIs do Google seguem a
                <a
                  href="https://developers.google.com/terms/api-services-user-data-policy"
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-foreground font-semibold"
                >
                  {" "}Google API Services User Data Policy
                </a>
                ,
                incluindo os requisitos de <strong className="text-foreground">Limited Use</strong>.
                Isso significa que os dados da sua agenda:
              </p>
              <ul className="list-none pl-0 space-y-1 text-muted-foreground">
                <li>❌ Não são vendidos nem cedidos a terceiros</li>
                <li>❌ Não são usados para publicidade, remarketing ou perfilamento comercial</li>
                <li>❌ Não são usados para treinar modelos de inteligência artificial</li>
                <li>❌ Não são lidos por pessoas, exceto com sua autorização expressa em suporte, por exigência legal ou para investigação de incidentes de segurança</li>
                <li>✅ São usados apenas para prestar o recurso de sincronização de agenda</li>
              </ul>

              <h3 className="text-base font-semibold">7.4 Retenção e exclusão</h3>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>Ao desconectar, a autorização é revogada no Google e as credenciais são apagadas imediatamente</li>
                <li>Por padrão, os eventos já presentes na sua Agenda são preservados; no momento de desconectar você pode optar por apagar as cópias locais dos eventos importados do Google</li>
                <li>Nada é apagado no seu Google Calendar quando você desconecta</li>
                <li>A exclusão da conta remove todos os dados de sincronização associados</li>
              </ul>
              <p className="text-muted-foreground">
                Você também pode revogar o acesso diretamente em{" "}
                <a
                  href="https://myaccount.google.com/permissions"
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-foreground"
                >
                  myaccount.google.com/permissions
                </a>
                .
              </p>
            </section>

            <section className="space-y-4" id="cookies-cadastro">
              <h2 className="text-xl font-semibold">Cookies e medição no cadastro</h2>
              <p>O cadastro utiliza o Google Tag Manager para carregar ferramentas de análise e publicidade do Google. Essas ferramentas podem receber dados técnicos, como IP, navegador, página visitada e interações, para medir publicidade e ajudar na sua otimização. Não enviamos os campos pessoais do formulário por esta instalação.</p>
              <p>Nas regiões que exigem consentimento, o contêiner só é carregado após autorização para análise e publicidade. A escolha pode ser revista em Configurações de cookies, no cadastro ou nesta página. A recusa e o sinal de privacidade do navegador bloqueiam o carregamento. Fora dessas regiões, a medição pode ser ativada quando não houver recusa.</p>
              <p>Registramos a data, as finalidades escolhidas e a versão do aviso no navegador. Esta instalação não inclui envio de conversões pelo servidor nem envio de dados pessoais para correspondência de clientes.</p>
              <a className="underline" href="https://business.safety.google/privacy/" target="_blank" rel="noopener noreferrer">Privacidade e segurança do Google</a>
              <SignupTracking policy />
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">8. Contato</h2>
              <p>Encarregado de Proteção de Dados (DPO):</p>
              <ul className="list-none pl-0 space-y-1 text-muted-foreground">
                <li><strong className="text-foreground">Nome:</strong> Matheus Rocha</li>
                <li><strong className="text-foreground">E-mail:</strong> suporte@agentesdesonhos.com.br</li>
                <li><strong className="text-foreground">Atendimento:</strong> Seg-Sex, 9h-18h</li>
              </ul>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <div className="border-t border-border/40 bg-card">
        <Footer />
      </div>
    </div>
  );
}
