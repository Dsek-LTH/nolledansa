import GroupAlbumsClient from "@/components/GroupAlbumsClient";
import { getGroupAlbums } from "@/lib/group-album-store";

export const metadata = { title: "Phøs – NolleDansa" };
export const dynamic = "force-dynamic";
export default async function PhosPage() {
  return <GroupAlbumsClient kind="phos" albums={await getGroupAlbums("phos")} />;
}
