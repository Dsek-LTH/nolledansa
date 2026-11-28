import "server-only";
import { query, withTransaction } from "@/lib/db";
import type { GroupAlbum, GroupAlbumEdit, GroupKind } from "@/lib/group-albums";

export async function getGroupAlbums(kind: GroupKind) {
  return query<GroupAlbum>("select * from group_albums where kind = $1 and status = 'approved' order by year desc, created_at desc", [kind]);
}

export async function getPendingGroupAlbums() {
  const [albums, edits] = await Promise.all([
    query<GroupAlbum>("select * from group_albums where status = 'pending' order by created_at"),
    query<GroupAlbumEdit>("select e.*, a.kind from group_album_edits e join group_albums a on a.id = e.album_id where e.status = 'pending' order by e.created_at"),
  ]);
  return { albums, edits };
}

export async function resolveGroupAlbum(id: string, edit: boolean, approve: boolean) {
  await withTransaction(async (client) => {
    if (edit) {
      const result = await client.query<GroupAlbumEdit>("select * from group_album_edits where id = $1 and status = 'pending' for update", [id]);
      const proposal = result.rows[0];
      if (!proposal) throw new Error("Förslaget har redan hanterats eller finns inte.");
      if (approve) {
        await client.query("update group_albums set section=$2, year=$3, name=$4, reception_name=$5, photos=$6 where id=$1 and status='approved'", [proposal.album_id, proposal.section, proposal.year, proposal.name, proposal.reception_name, proposal.photos]);
      }
      await client.query("update group_album_edits set status=$2 where id=$1", [id, approve ? "approved" : "rejected"]);
    } else {
      await client.query("update group_albums set status=$2 where id=$1 and status='pending'", [id, approve ? "approved" : "rejected"]);
    }
  });
}
