import { describe, expect, it } from "vitest";
import { SITE_URL, shareData } from "@/lib/site";

const file = new File(["x"], "card.png", { type: "image/png" });

describe("compartilhar", () => {
  it("manda a imagem com o link do site na mensagem", () => {
    const data = shareData(file, () => true);
    expect(data.files).toEqual([file]);
    expect(data.text).toContain(SITE_URL);
  });
  it("manda só a imagem quando o aparelho não aceita os dois", () => {
    expect(shareData(file, (d) => !d.text)).toEqual({ files: [file] });
  });
});
