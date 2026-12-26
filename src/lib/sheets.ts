import { TRIMESTERS, trimesterLabel } from "./subjects";

/** Hojas que se pueden imprimir: una por trimestre y la anual. */
export const SHEETS = [
  ...TRIMESTERS.map((number) => ({ key: String(number), label: trimesterLabel(number) })),
  { key: "anual", label: "Todo el año" },
];

export function parseSheet(value: unknown, fallback: number): string {
  return SHEETS.find((sheet) => sheet.key === value)?.key ?? String(fallback);
}
