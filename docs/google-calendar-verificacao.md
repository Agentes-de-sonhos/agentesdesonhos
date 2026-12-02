# Google Calendar — sincronização em mão única e verificação do Google

## O que mudou (02/12/2026)
- Sincronização só do Agentes de Sonhos para o Google, numa agenda secundária "Agentes de Sonhos" criada pelo app (id guardado em `google_calendar_app_calendars`, reaproveitado ao reconectar).
- Só compromissos com "Sincronizar com o Google Calendário" (`agency_events.sync_to_google`) são enviados. Reagendar atualiza a mesma cópia; cancelar/excluir/desmarcar apaga só a cópia vinculada.
- Id do evento no Google é determinístico (`ads` + uuid), então repetir ou reconectar não duplica.
- Nada é importado do Google. Os eventos importados pela versão antiga (`source = 'google'`) foram preservados no banco e não aparecem mais na Agenda.
- Motor bidirecional antigo fica desligado; só volta com o secret `GOOGLE_CALENDAR_LEGACY_TWO_WAY=true`.
- Retorno da conexão: o callback redireciona (302) para `<origem>/google-calendar/retorno?status=success|denied|error`. A origem só é aceita se for da plataforma ou domínio de agência ativo com portal administrativo. Nenhum token vai na URL.

## Migração das conexões atuais
- Nenhuma conexão foi revogada. Conexões antigas (permissão `calendar.events`) continuam atualizando os compromissos já vinculados no calendário principal.
- Compromissos novos só são enviados depois de reconectar (aviso `reconnect_required_for_app_calendar`). Ao reconectar com a nova permissão, uma cópia vinculada que ficou no calendário principal e não pode mais ser alterada é recriada na agenda "Agentes de Sonhos" na próxima alteração; a cópia antiga no principal não é apagada pelo app.

## Pendências no Google Auth Platform (não feitas aqui)
1. Branding: nome "Agentes de Sonhos", logo 120×120, e-mail de suporte, domínio autorizado `agentesdesonhos.com.br`.
2. Links: Política `https://app.agentesdesonhos.com.br/politicasdeprivacidade#google-calendar`, Termos `https://app.agentesdesonhos.com.br/termosdeuso`, página inicial `https://app.agentesdesonhos.com.br`.
3. URI de redirecionamento autorizado (já usado): `https://mlwwpckahhfsixplxwif.supabase.co/functions/v1/google-calendar-callback`.
4. Data Access: remover `calendar.events` e `calendar.calendars.readonly`; manter apenas `https://www.googleapis.com/auth/calendar.app.created`.
   Justificativa: "O app cria uma agenda secundária chamada Agentes de Sonhos e envia para ela apenas os compromissos que o usuário marca na plataforma. Não lê nem altera outras agendas."
5. Testar com usuário de teste antes de enviar; publicar o app (In production) e enviar para verificação.

## Roteiro do vídeo (2–3 min, em inglês ou com legendas)
1. Mostrar a URL do app e o login.
2. Agenda → "Conectar Google Calendar" → mostrar o aviso de agenda separada.
3. Tela de consentimento do Google com o client ID visível na barra de endereço e a permissão única.
4. Volta para a plataforma com "Google Calendário conectado com sucesso".
5. Criar um compromisso com "Sincronizar com o Google Calendário" ligado; abrir o Google Calendar e mostrar o evento na agenda "Agentes de Sonhos".
6. Reagendar e mostrar a mudança; excluir e mostrar a remoção.
7. Mostrar que eventos pessoais do Google não aparecem na plataforma; desconectar.
