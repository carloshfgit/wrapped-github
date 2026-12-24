// Gera preview/dist/index.html: a demo inteira num arquivo só, sem servidor.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const dist = "preview/dist";
mkdirSync(dist, { recursive: true });
execFileSync("npx", ["tailwindcss", "-i", "src/app/globals.css", "-o", `${dist}/app.css`, "--minify"], { stdio: "inherit" });

const js = await build({
  entryPoints: ["preview/main.tsx"],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2022",
  jsx: "automatic",
  tsconfig: "tsconfig.json",
  define: { "process.env.NODE_ENV": '"production"' },
});

const font = readFileSync("node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2").toString("base64");
const css = `@font-face{font-family:"Mona Sans Variable";font-weight:200 900;font-stretch:75% 125%;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}
${readFileSync(`${dist}/app.css`, "utf8")}`;
const script = js.outputFiles[0].text.replaceAll("</script", "<\\/script");

writeFileSync(
  `${dist}/index.html`,
  `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>GitHub Wrapped</title>
<meta name="claude:search" content="Demonstração de uma retrospectiva anual do GitHub em formato de stories, parecida com as retrospectivas de apps de música. A pessoa escolhe um perfil fictício e avança por telas coloridas em que 365 quadrados formam números, calendário, barras, uma cidade e um mascote em pixels.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>${css}</style>
</head>
<body><div id="app"></div><script>${script}</script></body>
</html>
`,
);
rmSync(`${dist}/app.css`);
console.log(`${dist}/index.html pronto`);
