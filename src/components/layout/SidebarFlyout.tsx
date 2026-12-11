import { useCallback, useEffect, useRef } from "react";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { SIDEBAR_ROW_CLASS } from "@/lib/sidebarAnchor";
import type { AppSidebarGroup } from "@/lib/appSidebarMenu";

/** Same full-width pointer and highlight for keyboard, mouse and trackpad menus. */
export const SIDEBAR_FLYOUT_ITEM_CLASS =
  "w-full min-h-9 cursor-pointer gap-3 rounded-md px-3 text-sm font-medium text-sidebar-foreground transition-none hover:bg-sidebar-accent focus:bg-sidebar-accent data-[highlighted]:bg-sidebar-accent focus:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

/** Portalled navigation keeps sidebar rows stable; Radix owns keyboard/focus handling. */
export function SidebarFlyout({ group, collapsed = false, active, open, onOpenChange, children, side = "right" }: {
  group: AppSidebarGroup;
  collapsed?: boolean;
  active: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  side?: "right" | "left" | "bottom";
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerOpened = useRef(false);
  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => clearTimer, [clearTimer]);
  useEffect(() => {
    if (!open) clearTimer();
  }, [open, clearTimer]);
  const scheduleClose = () => {
    clearTimer();
    if (pointerOpened.current) timer.current = setTimeout(() => onOpenChange(false), 300);
  };
  const id = `sidebar-flyout-${group.key}`;

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          variant={group.emphasis ? "default" : "ghost"}
          aria-label={group.title}
          aria-expanded={open}
          aria-controls={id}
          data-sidebar-row={group.key}
          onPointerEnter={(event) => {
            if (event.pointerType !== "mouse") return;
            clearTimer();
            pointerOpened.current = true;
            onOpenChange(true);
          }}
          onPointerLeave={scheduleClose}
          onPointerDown={(event) => {
            if (event.button !== 0 || event.ctrlKey) return;
            event.preventDefault();
            onOpenChange(pointerOpened.current && open ? true : !open);
            pointerOpened.current = false;
            clearTimer();
          }}
          onKeyDown={() => { pointerOpened.current = false; clearTimer(); }}
          className={cn("h-auto w-full rounded-lg px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring", SIDEBAR_ROW_CLASS,
            collapsed ? "justify-center" : "justify-start",
            !group.emphasis && "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground",
            !group.emphasis && (active || open) && "bg-sidebar-accent font-semibold")}
        >
          <group.icon className="h-5 w-5 shrink-0" />
          {!collapsed && <><span className="min-w-0 flex-1 truncate text-left">{group.title}</span><ChevronRight className="h-4 w-4 shrink-0" /></>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        id={id}
        aria-label={group.title}
        data-workspace-menu
        side={side}
        align={side === "bottom" ? "end" : "start"}
        sideOffset={12}
        collisionPadding={8}
        className="z-[80] w-56 max-w-[calc(100vw-1rem)] rounded-lg border-sidebar-border bg-sidebar p-1.5 text-sidebar-foreground shadow-md"
        onPointerEnter={clearTimer}
        onPointerLeave={scheduleClose}
        onFocusCapture={clearTimer}
        onCloseAutoFocus={(event) => { if (pointerOpened.current) event.preventDefault(); }}
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}