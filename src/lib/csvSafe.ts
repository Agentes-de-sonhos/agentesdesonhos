/**
 * Neutraliza fórmulas em células de CSV: um texto iniciado por `=`, `@`, tab/CR
 * ou por `+`/`-` seguido de algo que não é número/telefone ganha um apóstrofo,
 * e o Excel passa a mostrá-lo como texto em vez de calcular.
 */
export function csvCellText(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (/^[=@\t\r]/.test(s)) return `'${s}`;
  if (/^[+-]/.test(s) && !/^[+-][\d\s().,-]*$/.test(s)) return `'${s}`;
  return s;
}
