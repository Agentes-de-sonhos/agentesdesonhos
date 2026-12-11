import type { ReactNode } from "react";

interface FinancialSectionHeaderProps {
  title: string;
  id?: string;
  periodSelector?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}

export function FinancialSectionHeader({ title, id, periodSelector, children, actions }: FinancialSectionHeaderProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <h2 id={id} className="whitespace-nowrap text-xl font-semibold leading-tight sm:text-2xl">{title}</h2>
        {periodSelector}
      </div>
      {children}
      {actions && <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">{actions}</div>}
    </div>
  );
}
