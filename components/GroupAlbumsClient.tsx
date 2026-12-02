"use client";

/* Native images support local upload previews and the existing object-storage proxy. */
/* eslint-disable @next/next/no-img-element */
import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, CheckCircle, ChevronDown, ImagePlus, Loader2, PencilLine, Plus, Users, X } from "lucide-react";
import { GROUP_SECTIONS, MAX_GROUP_PHOTOS, MAX_PHOTO_BYTES, groupLabel, type GroupAlbum, type GroupKind } from "@/lib/group-albums";
import { getSectionTheme } from "@/lib/utils";
import GroupPhotoGallery from "@/components/GroupPhotoGallery";

const inputClass = "w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-base text-gray-900 focus:outline-2 focus:outline-brand-400";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50";

function AlbumForm({ kind, album, onCancel, onSuccess }: { kind: GroupKind; album: GroupAlbum | null; onCancel: () => void; onSuccess: () => void }) {
  const [photos, setPhotos] = useState<{ id: string; url: string; file?: File }[]>(() => (album?.photos ?? []).map((url) => ({ id: url, url })));
  const previewUrls = useRef<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function movePhoto(index: number, direction: -1 | 1) {
    setPhotos((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }
  useEffect(() => { formRef.current?.querySelector<HTMLInputElement>("input")?.focus(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!photos.length) { setError("Lägg till minst en gruppbild."); return; }
    const data = new FormData(event.currentTarget);
    data.set("kind", kind);
    if (album) data.set("album_id", album.id);
    const retained = photos.filter((photo) => !photo.file);
    const added = photos.filter((photo) => photo.file);
    retained.forEach((photo) => data.append("retained", photo.url));
    added.forEach((photo) => data.append("photos", photo.file!));
    const uploadOrder = [...retained, ...added];
    data.set("photo_order", JSON.stringify(photos.map((photo) => uploadOrder.indexOf(photo))));
    setBusy(true);
    try {
      const response = await fetch("/api/group-albums", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Kunde inte skicka formuläret.");
      onSuccess();
    } catch (err) { setError(err instanceof Error ? err.message : "Nätverksfel. Försök igen."); }
    finally { setBusy(false); }
  }

  const photoCount = photos.length;
  return <form ref={formRef} onSubmit={submit} className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7 shadow-sm scroll-mt-28">
    <fieldset disabled={busy} className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div><h2 className="text-xl font-bold text-gray-900">{album ? "Skicka ändringsförslag" : `Lägg till ${groupLabel(kind)}`}</h2><p className="mt-1 text-sm text-gray-500">Fält markerade med * är obligatoriska. {album ? "Ändringarna" : "Gruppen"} visas efter godkännande av admin.</p></div>
        <button type="button" onClick={onCancel} aria-label="Stäng formuläret" className="p-2 rounded-lg hover:bg-gray-100"><X className="h-5 w-5" /></button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-medium text-gray-700"><span>Sektion *</span><div className="relative"><select required name="section" defaultValue={album?.section ?? "D"} className={`${inputClass} appearance-none pr-10`}>{GROUP_SECTIONS.map((s) => <option key={s} value={s}>{s}-sektionen</option>)}</select><ChevronDown className="absolute right-3 top-3 h-5 w-5 pointer-events-none" /></div></label>
        <label className="space-y-2 text-sm font-medium text-gray-700"><span>År *</span><input name="year" required inputMode="numeric" pattern="([0-9]{2}|[0-9]{4})" maxLength={4} placeholder="2026" defaultValue={album?.year ?? ""} className={inputClass} /></label>
        {kind === "pepp" && <label className="space-y-2 text-sm font-medium text-gray-700"><span>Namn på pepp *</span><input name="name" required maxLength={120} defaultValue={album?.name ?? ""} className={inputClass} placeholder="Vad heter er grupp?" /></label>}
        <label className="space-y-2 text-sm font-medium text-gray-700"><span>Namn på nollningen (valfritt)</span><input name="reception_name" maxLength={120} defaultValue={album?.reception_name ?? ""} className={inputClass} placeholder="Vad heter er nollning?" /></label>
      </div>
      <div className="space-y-3">
        <div className="flex justify-between gap-3 text-sm"><p className="font-medium text-gray-700">Gruppbilder *</p><span className="text-gray-500">{photoCount} / 15 bilder</span></div>
        <label className={`flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-brand-300 bg-brand-50 p-6 text-center ${photoCount >= 15 ? "opacity-50" : "cursor-pointer hover:border-brand-400"}`}>
          <ImagePlus className="h-7 w-7 text-brand-700" /><span className="font-semibold text-gray-900">Välj gruppbilder</span><span className="text-sm text-gray-500">JPG, PNG eller WebP · högst 10 MB per bild · max 15 bilder</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={photoCount >= 15} className="block max-w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-gray-700" aria-label="Välj gruppbilder" onChange={(event) => {
            const selected = Array.from(event.target.files ?? []); event.target.value = "";
            if (photoCount + selected.length > MAX_GROUP_PHOTOS) { setError("Du kan ha högst 15 bilder. Ta bort en bild för att lägga till en annan."); return; }
            if (selected.some((f) => f.size > MAX_PHOTO_BYTES || !["image/jpeg", "image/png", "image/webp"].includes(f.type))) { setError("Välj JPG, PNG eller WebP, högst 10 MB per bild."); return; }
            setError("");
            const added = selected.map((file) => {
              const url = URL.createObjectURL(file);
              previewUrls.current.push(url);
              return { id: crypto.randomUUID(), url, file };
            });
            setPhotos((previous) => [...previous, ...added]);
          }} />
        </label>
        {photoCount > 0 && <div className="space-y-3">
          <p className="text-sm text-gray-500">Flytta bilderna med pilarna. Bild 1 visas först i bildspelet.</p>
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((photo, i) => <li key={photo.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="relative"><img src={photo.url} alt={`Gruppbild ${i + 1}`} className="h-28 w-full object-cover" /><button type="button" onClick={() => {
                if (photo.file) {
                  URL.revokeObjectURL(photo.url);
                  previewUrls.current = previewUrls.current.filter((url) => url !== photo.url);
                }
                setPhotos((current) => current.filter((item) => item.id !== photo.id));
              }} aria-label={`Ta bort bild ${i + 1}`} className="absolute right-1 top-1 rounded-full bg-black/70 p-2 text-white"><X className="h-4 w-4" /></button></div>
              <div className="flex items-center justify-between gap-1 p-1">
                <button type="button" disabled={i === 0} onClick={() => movePhoto(i, -1)} aria-label={`Flytta bild ${i + 1} bakåt`} className="rounded-lg p-3 text-gray-700 hover:bg-brand-50 disabled:opacity-30"><ArrowLeft className="h-4 w-4" /></button>
                <span className="text-sm font-medium text-gray-700">{i + 1}</span>
                <button type="button" disabled={i === photos.length - 1} onClick={() => movePhoto(i, 1)} aria-label={`Flytta bild ${i + 1} framåt`} className="rounded-lg p-3 text-gray-700 hover:bg-brand-50 disabled:opacity-30"><ArrowRight className="h-4 w-4" /></button>
              </div>
            </li>)}
          </ol>
        </div>}
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-3"><button className={buttonClass} type="submit">{busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}{busy ? "Skickar bilder…" : album ? "Skicka ändringsförslag" : `Skicka in ${groupLabel(kind)}`}</button><button type="button" onClick={onCancel} className="rounded-xl border border-gray-200 px-5 py-3 text-gray-700">Avbryt</button></div>
    </fieldset>
  </form>;
}

function AlbumCard({ album, onEdit }: { album: GroupAlbum; onEdit: () => void }) {
  const theme = getSectionTheme(album.section);
  return <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
    <div className="relative flex flex-wrap items-start justify-between gap-3 p-5 pr-16 sm:p-6"><div className="min-w-0"><p style={{ color: theme.normalized === "E" ? "#000000" : theme.accent }} className="mb-2 text-sm font-semibold">{album.year} · {groupLabel(album.kind, album.section)}</p><h3 className="break-words text-2xl font-bold text-gray-900">{album.name}</h3>{album.reception_name && <p className="mt-1 break-words text-gray-500">{album.reception_name}</p>}</div><button type="button" onClick={onEdit} aria-label={`Skicka ändringsförslag för ${album.name}`} title="Skicka ändringsförslag" className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center gap-2 rounded-lg border border-transparent text-sm text-gray-600 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-400 sm:static sm:h-auto sm:w-auto sm:border-gray-200 sm:px-3 sm:py-2 sm:hover:border-brand-400"><PencilLine className="h-4 w-4" /><span className="hidden sm:inline">Skicka ändringsförslag</span></button></div>
    <GroupPhotoGallery photos={album.photos} name={album.name} receptionName={album.reception_name} year={album.year} />
  </article>;
}

export default function GroupAlbumsClient({ kind, albums }: { kind: GroupKind; albums: GroupAlbum[] }) {
  const [form, setForm] = useState<GroupAlbum | "new" | null>(null);
  const [success, setSuccess] = useState(false);
  const [section, setSection] = useState("all");
  const [year, setYear] = useState<string | null>(null);
  const years = [...new Set(albums.map((album) => album.year))].sort((a, b) => Number(b) - Number(a));
  const selectedYear = year && years.includes(year) ? year : years[0];
  const sectionsWithAlbums = new Set(albums.filter((album) => album.year === selectedYear).map((album) => album.section));
  const visibleSections = section === "all"
    ? [...GROUP_SECTIONS.filter((s) => sectionsWithAlbums.has(s)), ...GROUP_SECTIONS.filter((s) => !sectionsWithAlbums.has(s))]
    : GROUP_SECTIONS.filter((s) => section === s);
  const formContainer = useRef<HTMLDivElement>(null);
  useEffect(() => { if (form) formContainer.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [form]);
  return <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:py-12">
    <header className="flex flex-wrap items-end justify-between gap-5"><div><h1 className="text-4xl font-bold tracking-tight text-gray-900">{groupLabel(kind)}</h1></div><button onClick={() => { setForm("new"); setSuccess(false); }} className={buttonClass}><Plus className="h-5 w-5" />Lägg till {groupLabel(kind)}</button></header>
    {success && <div role="status" className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700"><CheckCircle className="mt-0.5 h-5 w-5 shrink-0" /><p>Tack! Ditt bidrag har skickats till admin för granskning och visas när det har godkänts.</p></div>}
    <div ref={formContainer} className="scroll-mt-28">{form && <AlbumForm key={typeof form === "string" ? form : form.id} kind={kind} album={form === "new" ? null : form} onCancel={() => setForm(null)} onSuccess={() => { setForm(null); setSuccess(true); }} />}</div>
    <div className="flex flex-wrap items-center gap-2" aria-label="Filtrera på sektion">{["all", ...GROUP_SECTIONS].map((s) => <button key={s} onClick={() => setSection(s)} aria-pressed={section === s} className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${section === s ? "border-brand-400 bg-brand-50 text-gray-900" : "border-gray-200 bg-white text-gray-600 hover:border-brand-300"}`}>{s === "all" ? "Alla sektioner" : s}</button>)}</div>
    {section === "all" && years.length > 0 && <div className="space-y-3">
      <p className="text-sm font-medium text-gray-700">Välj år</p>
      <div role="group" aria-label="Filtrera på år" className="flex flex-wrap items-center gap-2">{years.map((availableYear) => <button key={availableYear} type="button" onClick={() => setYear(availableYear)} aria-pressed={selectedYear === availableYear} className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${selectedYear === availableYear ? "border-brand-400 bg-brand-50 text-gray-900" : "border-gray-200 bg-white text-gray-600 hover:border-brand-300"}`}>{availableYear}</button>)}</div>
    </div>}
    {visibleSections.map((s) => {
      const theme = getSectionTheme(s);
      const groups = albums.filter((album) => album.section === s && (section !== "all" || album.year === selectedYear));
      return <section key={s} aria-labelledby={`section-${s}`} className={section === "all" ? "overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm" : "space-y-5"}><div style={{ backgroundColor: theme.accent, color: theme.onAccent }} className={`flex items-center justify-between gap-4 border border-black/10 px-6 py-6 sm:px-8 ${section === "all" ? "" : "rounded-2xl"}`}><div><h2 id={`section-${s}`} className="text-2xl font-bold sm:text-3xl">{s}-sektionen</h2></div><Users className="h-9 w-9 shrink-0 opacity-70" /></div>
        <div className={section === "all" ? "p-4 sm:p-6" : ""}>{groups.length ? <div className="space-y-6">{groups.map((album) => <AlbumCard key={album.id} album={album} onEdit={() => { setForm(album); setSuccess(false); }} />)}</div> : <div className="rounded-2xl border border-dashed border-gray-200 px-5 py-8 text-center"><Camera className="mx-auto mb-3 h-7 w-7 text-gray-400" /><p className="font-medium text-gray-700">Här finns plats för era minnen.</p><p className="mt-1 text-sm text-gray-500">Inga {kind === "pepp" ? "pepp" : "phøs"} från {s}-sektionen{section === "all" && selectedYear ? ` för ${selectedYear}` : ""} har lagts till ännu.</p></div>}</div>
      </section>;
    })}
  </div>;
}
