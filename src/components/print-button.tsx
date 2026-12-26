"use client";

import { Button } from "./ui";

export function PrintButton({ children }: { children: React.ReactNode }) {
  return <Button onClick={() => window.print()}>{children}</Button>;
}
