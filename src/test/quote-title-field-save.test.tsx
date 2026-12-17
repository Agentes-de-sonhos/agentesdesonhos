import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuoteTitleField } from "@/components/quote/QuoteTitleField";
import type { Quote } from "@/types/quote";

const mocks = vi.hoisted(() => ({
  update: vi.fn(), confirmed: vi.fn(), toast: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({
    update: (data: unknown) => {
      mocks.update(data);
      return { eq: () => ({ select: () => ({ maybeSingle: mocks.confirmed }) }) };
    },
  }) },
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));

const earlier = { id: "demo-q1", destination: "Japão", trip_title: "Viagem para Japão 2027" } as Quote & { trip_title: string };
function Editor() {
  const { data } = useQuery({ queryKey: ["quote", earlier.id], queryFn: () => earlier, enabled: false });
  return <QuoteTitleField quote={data!} />;
}
function open() {
  const cache = new QueryClient();
  cache.setQueryData(["quote", earlier.id], earlier);
  cache.setQueryData(["quotes", "demo"], [earlier]);
  render(<QueryClientProvider client={cache}><Editor /></QueryClientProvider>);
  fireEvent.click(screen.getByTitle("Editar título"));
  const input = screen.getByRole("textbox", { name: "Título do orçamento" });
  fireEvent.change(input, { target: { value: "Japão · segunda proposta" } });
  return { cache, input };
}

beforeEach(() => vi.clearAllMocks());
describe("Título do orçamento: confirmação de salvamento", () => {
  it("atualiza a capa e a listagem com o mesmo título confirmado, sem piscar o antigo", async () => {
    mocks.confirmed.mockResolvedValueOnce({ data: { id: earlier.id, trip_title: "Japão · segunda proposta" }, error: null });
    const { cache } = open();
    fireEvent.click(screen.getByRole("button", { name: "Salvar título" }));
    expect(await screen.findByText("Japão · segunda proposta")).toBeInTheDocument();
    expect(screen.queryByText("Viagem para Japão 2027")).not.toBeInTheDocument();
    expect(mocks.update).toHaveBeenCalledWith({ trip_title: "Japão · segunda proposta" });
    expect(cache.getQueryData(["quotes", "demo"])).toEqual([{ ...earlier, trip_title: "Japão · segunda proposta" }]);
  });

  it.each([null, { id: earlier.id, trip_title: earlier.trip_title }])("não anuncia sucesso sem o novo valor confirmado (%j)", async (data) => {
    mocks.confirmed.mockResolvedValueOnce({ data, error: null });
    const { cache, input } = open();
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Não foi possível salvar o título" })));
    expect(input).toHaveValue("Japão · segunda proposta");
    expect(input).toBeEnabled();
    expect(cache.getQueryData(["quotes", "demo"])).toEqual([earlier]);
  });
});
