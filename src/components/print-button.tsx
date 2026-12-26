"use client";

import { Button } from "./ui";

export function PrintButton({ label = "Imprimir" }: { label?: string }) {
  return (
    <Button type="button" variant="primary" onClick={() => window.print()}>
      <span aria-hidden="true">⎙</span>
      {label}
    </Button>
  );
}
