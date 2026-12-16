import { describe, expect, it } from "vitest";
import {
  ABORTED_WRITE_MESSAGE,
  isRequestAbortError,
  retryAbortedWrite,
  writeErrorMessage,
} from "@/lib/requestAbort";

const aborted = { message: "AbortError: The operation was aborted.", code: "" };

describe("gravação interrompida antes do envio", () => {
  it("reconhece o erro mostrado no orçamento", () => {
    expect(isRequestAbortError(aborted)).toBe(true);
    expect(isRequestAbortError(new DOMException("x", "AbortError"))).toBe(true);
  });

  it("tenta de novo no máximo duas vezes", () => {
    expect(retryAbortedWrite(0, aborted)).toBe(true);
    expect(retryAbortedWrite(1, aborted)).toBe(true);
    expect(retryAbortedWrite(2, aborted)).toBe(false);
  });

  it("não repete erros reais do servidor e mantém a mensagem deles", () => {
    const denied = { message: "new row violates row-level security policy", code: "42501" };
    expect(retryAbortedWrite(0, denied)).toBe(false);
    expect(writeErrorMessage(denied)).toBe(denied.message);
  });

  it("mostra texto claro em vez do erro técnico", () => {
    expect(writeErrorMessage(aborted)).toBe(ABORTED_WRITE_MESSAGE);
  });
});
