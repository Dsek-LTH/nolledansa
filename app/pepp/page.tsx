import GroupAlbumsClient from "@/components/GroupAlbumsClient";
import { getGroupAlbums } from "@/lib/group-album-store";

export const metadata = { title: "Pepp – NolleDansa" };
export const dynamic = "force-dynamic";
export default async function PeppPage() {
  return <GroupAlbumsClient kind="pepp" albums={await getGroupAlbums("pepp")} />;
}
