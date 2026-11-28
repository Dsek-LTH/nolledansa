/* eslint-disable @next/next/no-img-element */
import { getPendingGroupAlbums } from "@/lib/group-album-store";
import { queryOne } from "@/lib/db";
import { groupLabel, type GroupAlbum } from "@/lib/group-albums";
import { reviewGroupAlbum } from "@/app/admin/actions";

function Details({ album }: { album: GroupAlbum }) {
  return <div className="space-y-3"><p className="break-words font-semibold text-gray-900">{album.name}</p><p className="break-words text-sm text-gray-500">{album.section}-sektionen · {album.year} · {album.reception_name}</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{album.photos.map((url, i) => <a key={url} href={url} rel="noreferrer"><img src={url} alt={`${album.name}, bild ${i + 1}`} loading="lazy" className="h-36 w-full rounded-lg bg-gray-100 object-contain" /></a>)}</div></div>;
}

export default async function AdminGroupAlbums({ pending }: { pending: Awaited<ReturnType<typeof getPendingGroupAlbums>> }) {
  const { albums, edits } = pending;
  const originals = await Promise.all(edits.map((edit) => queryOne<GroupAlbum>("select * from group_albums where id=$1", [edit.album_id])));
  if (!albums.length && !edits.length) return null;
  return <section className="space-y-4"><h2 className="text-xl font-bold text-gray-900">Pepp & Phøs · {albums.length + edits.length} ärenden</h2>{[...albums, ...edits].map((album) => {
    const isEdit = "album_id" in album;
    const original = isEdit ? originals[edits.findIndex((e) => e.id === album.id)] : null;
    return <article key={album.id} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5"><p className="text-sm font-semibold text-brand-700">{groupLabel(album.kind)} · {isEdit ? "Ändringsförslag" : "Ny grupp"}</p>{original && <details className="rounded-lg border border-gray-200 p-3"><summary className="cursor-pointer text-sm font-medium text-gray-700">Visa nuvarande uppgifter och bilder</summary><div className="mt-3"><Details album={original} /></div></details>}<Details album={album} /><div className="flex gap-3"><form action={reviewGroupAlbum.bind(null, album.id, isEdit, true)} className="flex-1"><button className="w-full rounded-lg bg-green-600 px-3 py-2.5 font-medium text-white">Godkänn</button></form><form action={reviewGroupAlbum.bind(null, album.id, isEdit, false)} className="flex-1"><button className="w-full rounded-lg bg-red-100 px-3 py-2.5 font-medium text-red-700">Neka</button></form></div></article>;
  })}</section>;
}
