"use client";

import { useEffect, useRef, useState } from "react";
import { SITE_URL, shareData } from "@/lib/site";
import type { YearStats } from "@/lib/stats/types";
import { CARD_FORMATS, type CardFormat, drawCard } from "@/story/card";

/** Troca o jeito de salvar onde o download comum não funciona (a prévia usa isto). */
export type SaveFile = (file: File) => Promise<void>;

export const download: SaveFile = async (file) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

const canShare = (file: File) =>
  matchMedia("(pointer: coarse)").matches && Boolean(navigator.canShare?.({ files: [file] }));

const action = "min-h-12 flex-1 border-2 border-[#1c0d14] px-4 text-[16px] font-bold";

export function CardDialog({ stats, saveFile, onClose }: { stats: YearStats; saveFile?: SaveFile; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [format, setFormat] = useState<CardFormat>("stories");
  const [image, setImage] = useState<{ file: File; url: string; format: CardFormat } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);

  useEffect(() => {
    let url: string | null = null;
    let gone = false;
    const make = async () => {
      const canvas = document.createElement("canvas");
      await drawCard(canvas, stats, format);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (gone) return;
      if (!blob) throw new Error("O navegador não gerou a imagem.");
      const file = new File([blob], `github-wrapped-${stats.year}-${format}.png`, { type: "image/png" });
      url = URL.createObjectURL(file);
      setImage({ file, url, format });
    };
    make().catch(() => {
      if (!gone) setMessage("Não deu para criar a imagem neste navegador.");
    });
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [stats, format]);

  const ready = image?.format === format ? image : null;

  const run = async (save: SaveFile) => {
    if (!ready) return;
    setMessage(null);
    try {
      await save(ready.file);
    } catch (error) {
      // Fechar a folha de compartilhamento não é um erro.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage("Não deu para salvar por aqui. Segure a imagem, ou clique nela com o botão direito, para salvar.");
    }
  };

  const copyLink = () =>
    navigator.clipboard
      .writeText(SITE_URL)
      .then(() => setMessage("Link copiado."))
      .catch(() => setMessage(`Não deu para copiar. O link é ${SITE_URL}`));

  return (
    <dialog
      ref={dialog}
      aria-labelledby="card-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[calc(100dvh-2*max(12px,env(safe-area-inset-top),env(safe-area-inset-bottom)))] w-[min(440px,calc(100vw-24px))] overflow-y-auto bg-white p-0 text-[#1c0d14] backdrop:bg-black/70"
    >
      <div className="p-5">
        <div className="-mt-2 -mr-3 flex items-center justify-between">
          <h2 id="card-title" className="text-[20px] font-extrabold">
            Seu card de {stats.year}
          </h2>
          <button type="button" aria-label="Fechar o card" onClick={onClose} className="grid size-11 place-items-center">
            <svg viewBox="0 0 16 16" className="size-4 stroke-current" strokeWidth="3" aria-hidden>
              <path d="M2 2l12 12M14 2L2 14" />
            </svg>
          </button>
        </div>

        <fieldset className="mt-1 flex border-2 border-[#1c0d14]">
          <legend className="sr-only">Formato</legend>
          {(Object.keys(CARD_FORMATS) as CardFormat[]).map((key) => (
            <label
              key={key}
              className="flex min-h-11 flex-1 cursor-pointer items-center justify-center text-[16px] font-semibold has-checked:bg-[#1c0d14] has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-[#1e3bff]"
            >
              <input
                type="radio"
                name="formato"
                value={key}
                checked={format === key}
                onChange={() => setFormat(key)}
                className="sr-only"
              />
              {CARD_FORMATS[key].name}
            </label>
          ))}
        </fieldset>

        <div className="mt-4 grid h-[min(54dvh,520px)] place-items-center">
          {ready && (
            <img
              src={ready.url}
              alt={`Card com o resultado ${stats.archetype.name}. ${stats.archetype.reason}`}
              className="max-h-[min(54dvh,520px)] max-w-full object-contain"
            />
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          {ready && !saveFile && canShare(ready.file) && (
            <button
              type="button"
              className={`${action} bg-[#1c0d14] text-white`}
              onClick={() => run((file) => navigator.share(shareData(file, (data) => navigator.canShare(data))))}
            >
              Compartilhar
            </button>
          )}
          <button type="button" disabled={!ready} className={`${action} disabled:opacity-50`} onClick={() => run(saveFile ?? download)}>
            Baixar imagem
          </button>
        </div>
        <button type="button" onClick={copyLink} className="mt-1 min-h-11 w-full text-[16px] font-semibold underline underline-offset-4">
          Copiar o link do site
        </button>
        <p role="status" className="mt-1 text-center text-[15px] leading-snug empty:hidden">
          {message}
        </p>
      </div>
    </dialog>
  );
}
