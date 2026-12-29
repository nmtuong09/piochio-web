/** Việc theo giờ và theo ngày. Chạy hai lần vẫn đúng. */
import { sql } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import type { FileStore } from "../files/local-store.ts";

/** Lượt AI giữ quá 5 phút thì trả lượt, tiền tính theo mức đã giữ. Phim xét riêng (G9). */
export async function expireAiReservations(db: Db) {
  await db.execute(sql`
    update ai_requests set status = 'expired', actual_vnd = reserved_vnd, settled_at = now()
    where status = 'reserved' and video_job_id is null and created_at < now() - interval '5 minutes'`);
}

/** Thời hạn giữ dữ liệu ở thiết kế database mục 6. */
export async function deleteExpired(db: Db, files: FileStore) {
  // Phim lỗi hoặc đã hủy: 30 ngày sau khi tạo, vì còn giữ nội dung thầy cô đã gửi.
  await db.execute(sql`delete from video_jobs
    where status in ('failed', 'cancelled') and created_at < now() - interval '30 days'`);
  // FR-PH-02: phim quá 30 ngày thì xóa; file của nó được dọn ngay ở vòng dưới.
  const films = await db.execute<{ output_file_id: string; subtitle_file_id: string | null }>(
    sql`delete from video_jobs where status = 'done' and expires_at < now()
        returning output_file_id, subtitle_file_id`,
  );
  const expired = films.rows
    .flatMap((film) => [film.output_file_id, film.subtitle_file_id])
    .filter((id) => id !== null);
  await db.execute(sql`delete from needs where created_at < now() - interval '12 months'`);
  await db.execute(sql`delete from admin_log where at < now() - interval '12 months'`);
  await db.execute(sql`delete from usage_events where created_at < now() - interval '12 months'`);
  await db.execute(sql`delete from sessions where expires_at < now() - interval '7 days'`);
  await db.execute(sql`delete from verifications where expires_at < now() - interval '7 days'`);
  await db.execute(sql`delete from review_tokens where expires_at < now() - interval '7 days'`);
  await db.execute(sql`delete from rate_counters where window_start < now() - interval '2 days'`);

  const old = await db.execute<{ id: string; storage_key: string }>(
    sql`select id, storage_key from files where created_at < now() - interval '7 days'
        or id in (select jsonb_array_elements_text(${JSON.stringify(expired)}::jsonb)::uuid)`,
  );
  for (const file of old.rows) {
    try {
      // Xóa file lỗi thì dòng ghi file còn nguyên, lần dọn sau làm lại.
      await db.transaction(async (tx) => {
        await tx.execute(sql`delete from files where id = ${file.id}`);
        await files.delete(file.storage_key);
      });
    } catch (error) {
      // Còn bảng đang dùng file này thì giữ lại. PostgreSQL 18 báo 23001 cho RESTRICT.
      const cause = (error as { cause?: { code?: string }; code?: string }).cause ?? error;
      const { code } = cause as { code?: string };
      if (code !== "23001" && code !== "23503") throw error;
    }
  }
}
