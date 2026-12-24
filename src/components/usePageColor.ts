import { useEffect } from "react";

/**
 * Pinta o que fica fora do conteúdo: a faixa do relógio, a barra do navegador e o "elástico" da rolagem.
 * O Safari do iOS 26 usa o fundo da página; os anteriores e o Chrome do Android usam o theme-color.
 */
export function usePageColor(color: string) {
  useEffect(() => {
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.append(meta);
    }
    meta.content = color;
  }, [color]);
}
