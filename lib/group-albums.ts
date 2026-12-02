import type { Section } from "@/lib/types";

export const GROUP_SECTIONS: Section[] = ["D", "A", "E", "F", "I", "ING", "K", "M", "V", "W"];
export type GroupKind = "pepp" | "phos";
const PEPP_NAMES: Record<string, string> = {
  D: "Pepp",
  A: "Pepp",
  E: "Phørstärkarna",
  F: "Reiseleiter",
  I: "Peppi",
  ING: "PartypINGla",
  K: "pHaktor",
  M: "Phør",
  V: "Pepp",
  W: "Wepp",
};
export const groupLabel = (kind: GroupKind, section?: string) => kind === "pepp" ? (section && PEPP_NAMES[section]) || "Pepp" : "Phøs";
export const MAX_GROUP_PHOTOS = 15;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

export interface GroupAlbum {
  id: string;
  kind: GroupKind;
  section: Section;
  year: string;
  name: string;
  reception_name: string;
  photos: string[];
  status: "pending" | "approved" | "rejected";
  created_at: string;
}
export interface GroupAlbumEdit extends GroupAlbum {
  album_id: string;
}
