import { createRoot } from "react-dom/client";
import { download, type SaveFile } from "@/components/CardDialog";
import { DemoApp } from "@/components/DemoApp";

interface Downloads {
  save(file: { filename: string; data: Blob }): Promise<unknown>;
}

/** Na prévia dentro do Claude, downloads passam pela API da página; no arquivo local, é um download comum. */
const save: SaveFile = async (file) => {
  const { claude } = window as { claude?: { use(name: string): Promise<unknown> } };
  if (!claude) return download(file);
  const downloads = (await claude.use("downloads")) as Downloads | null;
  if (!downloads) throw new Error("Download indisponível");
  await downloads.save({ filename: file.name, data: file });
};

createRoot(document.getElementById("app")!).render(<DemoApp saveFile={save} />);
