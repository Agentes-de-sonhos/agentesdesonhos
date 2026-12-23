import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { bookingRequestDeepLink } from "./notify.ts";

Deno.test("pedido de reserva abre a gestão no domínio da própria agência", () => {
  assertEquals(
    bookingRequestDeepLink({ travel_file_id: "f1" }, "www.kaributurismo.com.br"),
    "https://www.kaributurismo.com.br/gestao/reservas/f1",
  );
  assertEquals(
    bookingRequestDeepLink({ opportunity_id: "o1" }, "kaributurismo.com.br"),
    "https://kaributurismo.com.br/gestao/crm/funil?opportunity=o1",
  );
});

Deno.test("sem domínio próprio válido, usa o app principal", () => {
  assertEquals(bookingRequestDeepLink({ travel_file_id: "f1" }), "https://app.agentesdesonhos.com.br/reservas/f1");
  assertEquals(
    bookingRequestDeepLink({ travel_file_id: "f1" }, "sitelab.local"),
    "https://app.agentesdesonhos.com.br/reservas/f1",
  );
});
