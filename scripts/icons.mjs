// Gera a logo (o rosto de um gatinho) para a aba e para a tela inicial do iPhone: npm run icons
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const BACKGROUND = "#ff6a3d";
const COLORS = { A: "#4a1233", W: "#ffffff", K: "#1c0d14", P: "#ff8fcb" };
// 16×16: em 16, 32 e 48 px, cada quadrado cai em pixels inteiros e a borda fica nítida.
const ROWS = [
  "................",
  ".AA..........AA.",
  ".AAA........AAA.",
  ".AAAAAAAAAAAAAA.",
  ".AAWWWAAAAWWWAA.",
  ".AWWWWWAAWWWWWA.",
  ".AWWWWWAAWWWWWA.",
  ".AWWKKWAAWKKWWA.",
  ".AWWKKWAAWKKWWA.",
  ".AWWWWWAAWWWWWA.",
  ".AAWWWAPPAWWWAA.",
  ".AAAAAAPPAAAAAA.",
  ".AAAAAAAAAAAAAA.",
  "..AAAAAAAAAAAA..",
  "...AAAAAAAAAA...",
  "................",
];

// A boca é a única parte em traço liso, nas mesmas unidades da grade: um risco que desce do focinho e abre num "^".
const MOUTH = {
  lines: [
    [[8, 12], [8, 13]],
    [[6.6, 14.2], [8, 12.8], [9.4, 14.2]],
  ],
  width: 0.5,
  color: COLORS.W,
};

function svg() {
  const rects = ROWS.flatMap((row, y) =>
    [...row.matchAll(/([A-Z])\1*/g)].map(
      (m) => `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1" fill="${COLORS[m[1]]}"/>`,
    ),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="${BACKGROUND}"/>${rects.join("")}<path d="${MOUTH.lines.map((line) => `M${line.map((p) => p.join(" ")).join("L")}`).join("")}" fill="none" stroke="${MOUTH.color}" stroke-width="${MOUTH.width}" shape-rendering="auto"/></svg>\n`;
}

/** Quanto do pixel o traço cobre, de 0 a 1, com 8×8 amostras. */
function mouthCoverage(px, py, unit, margin) {
  const segments = MOUTH.lines.flatMap((line) => line.slice(1).map((end, i) => [line[i], end]));
  const N = 8;
  let hits = 0;
  for (let i = 0; i < N * N; i++) {
    const x = (px + ((i % N) + 0.5) / N - margin) / unit;
    const y = (py + (Math.floor(i / N) + 0.5) / N - margin) / unit;
    const inside = segments.some(([[ax, ay], [bx, by]]) => {
      const length = Math.hypot(bx - ax, by - ay);
      const along = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length;
      const across = ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / length;
      return along >= 0 && along <= length && Math.abs(across) <= MOUTH.width / 2;
    });
    if (inside) hits++;
  }
  return hits / (N * N);
}

const channels = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** PNG quadrado e opaco: o iPhone pintaria o transparente de preto. O canal alfa existe porque o Next o exige no .ico. */
function png(size, unit) {
  const margin = (size - unit * 16) / 2;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cell = ROWS[Math.floor((y - margin) / unit)]?.[Math.floor((x - margin) / unit)];
      const cover = mouthCoverage(x, y, unit, margin);
      const mouth = channels(MOUTH.color);
      const rgb = channels(COLORS[cell] ?? BACKGROUND).map((c, i) => Math.round(c + (mouth[i] - c) * cover));
      raw.set([...rgb, 255], y * (size * 4 + 1) + 1 + x * 4);
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6], 8);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([signature, chunk("IHDR", header), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

function ico(images) {
  const head = Buffer.alloc(6 + images.length * 16);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + i * 16;
    head.set([size, size], at);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.data)]);
}

writeFileSync("src/app/icon.svg", svg());
writeFileSync("src/app/apple-icon.png", png(180, 10));
writeFileSync("src/app/favicon.ico", ico([1, 2, 3].map((unit) => ({ size: unit * 16, data: png(unit * 16, unit) }))));
