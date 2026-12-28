/** Dữ liệu biểu mẫu mục: đọc ở máy chủ, dùng ở trình duyệt. */
import { findTeamItem, findTeamPost, listAttachableItems, listMembers } from "@piochio/adapters";
import { SELF_REVIEWER } from "@piochio/contracts";
import "server-only";
import { server } from "@/server/context";

export type EditedItem = NonNullable<Awaited<ReturnType<typeof findTeamItem>>>;
export type Reviewer = { value: string; label: string };

/** Người xem lại chọn trong thành viên nhóm; chính mình vẫn hiện để báo rõ là không được. */
export async function reviewersFor(name: string): Promise<Reviewer[]> {
  return (await listMembers(server().db)).map((member) =>
    member.name === name
      ? { value: SELF_REVIEWER, label: `${member.name} (chính mình)` }
      : { value: member.name, label: member.name },
  );
}

export const teamItem = (slug: string) => findTeamItem(server().db, slug);

export type EditedPost = NonNullable<Awaited<ReturnType<typeof findTeamPost>>>;
export const teamPost = (slug: string) => findTeamPost(server().db, slug);
export const attachableItems = () => listAttachableItems(server().db);
