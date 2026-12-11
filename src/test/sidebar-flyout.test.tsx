import { useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SidebarFlyout, SIDEBAR_FLYOUT_ITEM_CLASS } from "@/components/layout/SidebarFlyout";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { APP_CREATE_GROUP, APP_PROJECTS_GROUP } from "@/lib/appSidebarMenu";

beforeAll(() => {
  class TestPointerEvent extends MouseEvent {
    pointerType: string;
    constructor(type: string, options: PointerEventInit = {}) {
      super(type, options);
      this.pointerType = options.pointerType ?? "mouse";
    }
  }
  vi.stubGlobal("PointerEvent", TestPointerEvent);
});
afterEach(cleanup);
afterAll(() => vi.unstubAllGlobals());
function Harness() {
  const [open, setOpen] = useState<string | null>(null);
  const [selected, setSelected] = useState("");
  return <>
    {[APP_CREATE_GROUP, APP_PROJECTS_GROUP].map((group) => (
      <SidebarFlyout key={group.key} group={group} active={false} open={open === group.key}
        onOpenChange={(next) => setOpen(next ? group.key : null)}>
        {group.items.map((item) => <DropdownMenuItem key={item.key} className={SIDEBAR_FLYOUT_ITEM_CLASS} onSelect={() => setSelected(item.url)}>{item.title}</DropdownMenuItem>)}
      </SidebarFlyout>
    ))}
    <output aria-label="Destino">{selected}</output>
  </>;
}

describe("submenus laterais", () => {
  it("abre com ponteiro, preserva a passagem pelo intervalo e fecha após sair das opções", async () => {
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Criar novo" });
    fireEvent.pointerEnter(trigger, { pointerType: "mouse" });
    const menu = await screen.findByRole("menu", { name: "Criar novo" });
    fireEvent.pointerLeave(trigger, { pointerType: "mouse" });
    await new Promise((resolve) => setTimeout(resolve, 100));
    fireEvent.pointerEnter(menu, { pointerType: "mouse" });
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(screen.getByRole("menu", { name: "Criar novo" })).toBeTruthy();
    fireEvent.pointerLeave(menu, { pointerType: "mouse" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("abre por teclado, navega nas opções e fecha por Esc retornando ao acionador", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Criar novo" });
    trigger.focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it.each([
    ...APP_CREATE_GROUP.items.map((item) => ({ ...item, groupTitle: "Criar novo" })),
    ...APP_PROJECTS_GROUP.items.map((item) => ({ ...item, groupTitle: "Meus projetos" })),
  ])("clique em $title aciona $url", async (item) => {
    const user = userEvent.setup();
    render(<Harness />);
    fireEvent.pointerDown(screen.getByRole("button", { name: item.groupTitle }), { pointerType: "touch", button: 0, ctrlKey: false });
    const row = await screen.findByRole("menuitem", { name: item.title });
    expect(row).toHaveClass("w-full", "cursor-pointer", "hover:bg-sidebar-accent", "data-[highlighted]:bg-sidebar-accent");
    expect(row).not.toHaveClass("cursor-default");
    await user.click(row);
    expect(screen.getByLabelText("Destino").textContent).toBe(item.url);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});