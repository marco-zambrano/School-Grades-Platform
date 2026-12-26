import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Libreta de notas",
  description:
    "Calificaciones por curso, trimestre y materia, con libreta e informe anual listos para imprimir",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

/** Aplica el tema y el tamaño de letra antes del primer pintado, sin parpadeo. */
const preferencesBootstrap = `try {
  var root = document.documentElement, theme = localStorage.getItem('theme');
  if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);
  if (localStorage.getItem('letter') === 'big') root.setAttribute('data-letter', 'big');
} catch {}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${inter.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: preferencesBootstrap }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
