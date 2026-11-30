import { useState } from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { CrmSearchField, CrmMaximizeButton } from "@/components/crm/CrmToolbarControls";

afterEach(cleanup);

function SearchHarness({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState("");
  return <CrmSearchField value={value} label="Buscar clientes" onChange={(next) => { setValue(next); onChange(next); }} />;
}

describe("Ações compartilhadas do CRM", () => {
  it("encaminha o termo digitado e mantém a busca disponível ao perder o foco", () => {
    const onChange = vi.fn();
    render(<SearchHarness onChange={onChange} />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "Ana" } });
    fireEvent.blur(input);
    expect(onChange).toHaveBeenLastCalledWith("Ana");
    expect(input).toHaveValue("Ana");
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.blur(input);
    fireEvent.change(input, { target: { value: "Carlos" } });
    expect(onChange).toHaveBeenLastCalledWith("Carlos");
  });

  it("limpa o filtro com Escape sem fechar a busca", () => {
    const onChange = vi.fn();
    render(<SearchHarness onChange={onChange} />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "Lisboa" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onChange).toHaveBeenLastCalledWith("");
    expect(input).toHaveValue("");
  });

  it.each([false, true])("preserva a ação de tela cheia, maximizado=%s", (isMaximized) => {
    const onClick = vi.fn();
    render(<CrmMaximizeButton isMaximized={isMaximized} onClick={onClick} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});