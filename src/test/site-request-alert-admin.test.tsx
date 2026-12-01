import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/** Captura as inscrições feitas no Realtime para conferir o escopo por papel. */
const subscriptions: Array<Record<string, unknown>> = [];
let handler: ((payload: { new: Record<string, unknown> }) => void) | null = null;
let role: "admin" | "agente" = "agente";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    channel: () => {
      const ch = {
        on: (_event: string, config: Record<string, unknown>, cb: typeof handler) => {
          subscriptions.push(config);
          handler = cb;
          return ch;
        },
        subscribe: () => ch,
      };
      return ch;
    },
    removeChannel: () => {},
    from: () => ({ select: () => ({ eq: async () => ({ data: [{ role }], error: null }) }) }),
  },
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "11111111-1111-4111-8111-111111111111" } }),
}));

import { AgencyAdminNavProvider } from "@/lib/agencyAdminNav";
import { NewSiteRequestAlert } from "@/components/leads/NewSiteRequestAlert";

const SITE_OWNER = "77777777-7777-4777-8777-777777777777";
const OTHER_OWNER = "88888888-8888-4888-8888-888888888888";

function renderAlert(inAgency: boolean) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        {inAgency ? <AgencyAdminNavProvider><NewSiteRequestAlert agencyOwnerId={SITE_OWNER} /></AgencyAdminNavProvider> : <NewSiteRequestAlert agencyOwnerId={SITE_OWNER} />}
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  subscriptions.length = 0;
  handler = null;
});

describe("aviso na tela das solicitações do site", () => {
  it("não assina nem mostra avisos no painel da plataforma", () => {
    role = "admin";
    renderAlert(false);
    expect(subscriptions).toHaveLength(0);
    expect(screen.queryByText("Nova solicitação recebida pelo site")).not.toBeInTheDocument();
  });

  it("administrador na gestão só recebe pedidos da agência aberta", async () => {
    role = "admin";
    renderAlert(true);
    await waitFor(() => expect(subscriptions).toHaveLength(1));
    expect(subscriptions[0].filter).toBe(`agency_user_id=eq.${SITE_OWNER}`);

    const row = { id: "req-1", lead_name: "Teste", hostname: "www.immturismo.com.br" };
    act(() => handler?.({ new: { ...row, agency_user_id: OTHER_OWNER } }));
    expect(screen.queryByText("Nova solicitação recebida pelo site")).not.toBeInTheDocument();
    act(() => handler?.({ new: { ...row, agency_user_id: SITE_OWNER } }));
    expect(await screen.findByText("Nova solicitação recebida pelo site")).toBeInTheDocument();
  });
});
