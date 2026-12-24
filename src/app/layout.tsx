import "@fontsource-variable/mona-sans/wdth.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "GitHub Wrapped",
  description: "A retrospectiva do seu ano no GitHub, contada por 365 quadrados.",
  // Aberto pela tela inicial do iPhone: sem as barras do Safari e com a cor do slide atrás do relógio.
  appleWebApp: { capable: true, title: "GitHub Wrapped", statusBarStyle: "black-translucent" },
  // O Next só gera a versão sem prefixo.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ff6a3d" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
