"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";

interface GroupPhotoGalleryProps {
  photos: string[];
  name: string;
  receptionName: string;
  year: string;
}

export default function GroupPhotoGallery({ photos, name, receptionName, year }: GroupPhotoGalleryProps) {
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const currentIndex = index % photos.length;
  const multiple = photos.length > 1;
  const description = `${name}, ${receptionName} ${year} – gruppbild ${currentIndex + 1}`;

  function move(direction: number) {
    setIndex((current) => (current + direction + photos.length) % photos.length);
  }

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [expanded]);

  function navigation(direction: -1 | 1, enlarged = false) {
    return <button
      type="button"
      onClick={() => move(direction)}
      aria-label={direction === -1 ? "Föregående bild" : "Nästa bild"}
      className={`absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur-[2px] transition-colors hover:bg-black/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 sm:static sm:translate-y-0 ${direction === -1 ? "left-2" : "right-2"} ${enlarged ? "sm:border-white/30 sm:bg-black/40 sm:text-white sm:hover:bg-white/20" : "sm:border-gray-200 sm:bg-white sm:text-gray-700 sm:shadow-sm sm:hover:border-brand-400 sm:hover:bg-brand-50"}`}
    >{direction === -1 ? <ChevronLeft className="h-6 w-6" /> : <ChevronRight className="h-6 w-6" />}</button>;
  }

  return <div
    role="region"
    aria-label={`Gruppbilder på ${name}`}
    aria-roledescription="bildspel"
    className="space-y-3 px-2 pb-4 sm:px-5 sm:pb-5"
    onKeyDown={(event) => {
      if (!multiple || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }}
  >
    <div className={`relative sm:grid sm:items-center sm:gap-4 ${multiple ? "sm:grid-cols-[auto_minmax(0,1fr)_auto]" : "sm:grid-cols-1"}`}>
      {multiple && navigation(-1)}
      <button
        type="button"
        onClick={() => { dialog.current?.showModal(); setExpanded(true); }}
        aria-label={`Förstora bild ${currentIndex + 1} på ${name}`}
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 sm:aspect-[16/10]"
      >
        <img src={photos[currentIndex]} alt={description} loading="lazy" className="h-auto w-full object-contain sm:h-full" />
        <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white transition-colors group-hover:bg-black/80" aria-hidden="true"><ZoomIn className="h-4 w-4" /></span>
      </button>
      {multiple && navigation(1)}
    </div>
    <p aria-live={expanded ? "off" : "polite"} aria-atomic="true" className="text-center text-sm text-gray-500">Bild {currentIndex + 1} av {photos.length}</p>

    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={() => setExpanded(false)}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      className="fixed inset-0 m-auto h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0 text-white backdrop:bg-black/90"
    >
      {expanded && <div
        className="flex h-full flex-col gap-4 p-3 sm:p-6"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0"><h2 id={titleId} className="break-words text-lg font-semibold">{name}</h2><p aria-live="polite" aria-atomic="true" className="mt-1 text-sm text-white/70">Bild {currentIndex + 1} av {photos.length} · {year}</p></div>
          <button type="button" autoFocus onClick={() => dialog.current?.close()} aria-label="Stäng förstoringen" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-brand-400"><X className="h-6 w-6" /></button>
        </div>
        <div className={`relative min-h-0 flex-1 sm:grid sm:items-center sm:gap-5 ${multiple ? "sm:grid-cols-[auto_minmax(0,1fr)_auto]" : "sm:grid-cols-1"}`} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
          {multiple && navigation(-1, true)}
          <img src={photos[currentIndex]} alt={description} className="h-full min-h-0 w-full object-contain" />
          {multiple && navigation(1, true)}
        </div>
        <p className="text-center text-sm text-white/70">{multiple ? "Bläddra med pilarna. " : ""}Stäng med krysset eller Escape.</p>
      </div>}
    </dialog>
  </div>;
}
