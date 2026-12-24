/** Endereço que vai no card e na mensagem. Fixo, para a prévia da Vercel não divulgar o link dela. */
export const SITE_URL = "https://wrapped-github-eosin.vercel.app";
export const SITE_HOST = new URL(SITE_URL).host;

export const SHARE_TEXT = `Este foi o meu ano no GitHub. Veja o seu: ${SITE_URL}`;

/** Imagem com a mensagem e o link; só a imagem onde o aparelho não aceita os dois juntos. */
export function shareData(file: File, canShare: (data: ShareData) => boolean): ShareData {
  // O link vai dentro do texto: vários aplicativos ignoram o campo `url` quando há arquivo.
  const complete = { files: [file], text: SHARE_TEXT };
  return canShare(complete) ? complete : { files: [file] };
}
