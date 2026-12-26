import { SegLinks } from "./ui";

const TABS = [
  { href: "/entrar", label: "Ya tengo cuenta" },
  { href: "/registrarse", label: "Soy nuevo aquí" },
];

export function AuthTabs({ active }: { active: string }) {
  return (
    <div>
      <SegLinks
        label="Entrar o crear cuenta"
        items={TABS.map((tab) => ({ ...tab, active: tab.href === active }))}
      />
    </div>
  );
}
