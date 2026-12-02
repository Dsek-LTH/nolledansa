import { query, queryOne } from "@/lib/db";
import { deleteObject, uploadObject } from "@/lib/object-storage";
import { GROUP_SECTIONS, MAX_GROUP_PHOTOS, MAX_PHOTO_BYTES, type GroupAlbum } from "@/lib/group-albums";

export const runtime = "nodejs";

class InputError extends Error {}

// Bound the request before parsing multipart data, including chunked requests.
async function readForm(request: Request) {
  const limit = MAX_GROUP_PHOTOS * MAX_PHOTO_BYTES + 1024 * 1024;
  if (Number(request.headers.get("content-length")) > limit) throw new InputError("Bilderna är för stora.");
  if (!request.body) throw new InputError("Formuläret saknas.");
  let bytes = 0;
  const body = request.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes > limit) throw new InputError("Bilderna är för stora.");
      controller.enqueue(chunk);
    },
  }));
  try {
    return await new Response(body, { headers: { "content-type": request.headers.get("content-type") ?? "" } }).formData();
  } catch {
    throw new InputError("Kunde inte läsa bilderna. Kontrollera filstorleken och försök igen.");
  }
}

function imageType(bytes: Buffer) {
  if (bytes.length >= 12 && bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return { type: "image/jpeg", ext: "jpg" };
  if (bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return { type: "image/png", ext: "png" };
  if (bytes.length >= 16 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return { type: "image/webp", ext: "webp" };
  throw new InputError("Välj bilder i JPG-, PNG- eller WebP-format.");
}

export async function POST(request: Request) {
  const uploaded: string[] = [];
  try {
    const form = await readForm(request);
    const text = (key: string) => typeof form.get(key) === "string" ? String(form.get(key)).trim() : "";
    const kind = text("kind");
    const section = text("section");
    let year = text("year");
    if (/^\d{2}$/.test(year)) year = `20${year}`;
    let name = text("name");
    const reception = text("reception_name");
    if (kind !== "pepp" && kind !== "phos") throw new InputError("Ogiltig grupptyp.");
    if (!GROUP_SECTIONS.some((s) => s === section) || !/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > 2100 || (kind === "pepp" && !name) || name.length > 120 || reception.length > 120) {
      throw new InputError("Fyll i sektion, år (1900–2100) och peppets namn om du lägger till pepp. Namn får vara högst 120 tecken.");
    }
    const albumId = text("album_id");
    if (albumId && !/^[0-9a-f-]{36}$/i.test(albumId)) throw new InputError("Ogiltig grupp.");
    const album = albumId ? await queryOne<GroupAlbum>("select * from group_albums where id=$1 and kind=$2 and status='approved'", [albumId, kind]) : null;
    if (albumId && !album) throw new InputError("Gruppen finns inte.");
    if (kind === "phos" && !name) name = album?.name || `Phøs ${year}`;
    const retained = form.getAll("retained");
    if (retained.some((photo) => typeof photo !== "string" || !album?.photos.includes(photo)) || new Set(retained).size !== retained.length) throw new InputError("Ogiltiga befintliga bilder.");
    const files = form.getAll("photos").filter((file): file is File => file instanceof File && file.size > 0);
    if (files.length + retained.length < 1 || files.length + retained.length > MAX_GROUP_PHOTOS) throw new InputError("Välj mellan 1 och 15 bilder.");
    if (files.some((file) => file.size > MAX_PHOTO_BYTES)) throw new InputError("Varje bild får vara högst 10 MB.");
    const count = retained.length + files.length;
    let order: number[] = Array.from({ length: count }, (_, i) => i);
    if (form.has("photo_order")) {
      try {
        const parsed: unknown = JSON.parse(text("photo_order"));
        if (!Array.isArray(parsed) || parsed.length !== count || new Set(parsed).size !== count || parsed.some((index) => !Number.isInteger(index) || index < 0 || index >= count)) {
          throw new Error();
        }
        order = parsed;
      } catch {
        throw new InputError("Ogiltig bildordning. Försök igen.");
      }
    }
    const photos = retained as string[];
    for (const file of files) {
      const bytes = Buffer.from(await file.arrayBuffer());
      const format = imageType(bytes);
      const key = `groups/${kind}/${crypto.randomUUID()}.${format.ext}`;
      const result = await uploadObject({ key, body: bytes, contentType: format.type });
      uploaded.push(key);
      photos.push(result.url);
    }
    const orderedPhotos = order.map((index) => photos[index]);
    if (album) {
      await query("insert into group_album_edits (album_id, section, year, name, reception_name, photos) values ($1,$2,$3,$4,$5,$6)", [album.id, section, year, name, reception, orderedPhotos]);
    } else {
      await query("insert into group_albums (kind, section, year, name, reception_name, photos) values ($1,$2,$3,$4,$5,$6)", [kind, section, year, name, reception, orderedPhotos]);
    }
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    await Promise.allSettled(uploaded.map(deleteObject));
    if (error instanceof InputError) return Response.json({ error: error.message }, { status: 400 });
    console.error("[Group albums]", error);
    return Response.json({ error: "Kunde inte spara. Försök igen om en stund." }, { status: 500 });
  }
}
