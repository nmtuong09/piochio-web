//! Tìm file trong view `app_host_files`. Là trait để kiểm thử không cần database.

use std::future::Future;
use std::pin::Pin;
use std::time::Duration;

use sqlx::Row as _;
use sqlx::postgres::{PgPool, PgPoolOptions, PgRow};

#[derive(Clone, Debug)]
pub struct FileRow {
    pub storage_key: String,
    pub sha256: String,
    pub size_bytes: i64,
    pub status: String,
}

pub type LookupError = Box<dyn std::error::Error + Send + Sync>;
pub type LookupFuture<'a> =
    Pin<Box<dyn Future<Output = Result<Option<FileRow>, LookupError>> + Send + 'a>>;

/// Hai hàm trả dòng ở mọi trạng thái. Việc lọc "Đã đăng" nằm ở handler.
pub trait Lookup: Send + Sync + 'static {
    fn by_item<'a>(&'a self, item_id: &'a str) -> LookupFuture<'a>;
    fn by_file<'a>(&'a self, file_id: &'a str) -> LookupFuture<'a>;
}

/// Đúng dạng `web` và PostgreSQL ghi ra: 36 ký tự, chữ thường, có gạch.
pub fn is_uuid(value: &str) -> bool {
    value.len() == 36
        && value.bytes().enumerate().all(|(i, b)| match i {
            8 | 13 | 18 | 23 => b == b'-',
            _ => matches!(b, b'0'..=b'9' | b'a'..=b'f'),
        })
}

pub struct PgLookup(PgPool);

impl PgLookup {
    /// Không nối ngay: database chưa lên thì dịch vụ vẫn chạy, `/healthz` vẫn trả 200.
    pub fn connect_lazy(url: &str) -> Result<Self, String> {
        PgPoolOptions::new()
            .max_connections(5)
            .acquire_timeout(Duration::from_secs(5))
            .connect_lazy(url)
            .map(Self)
            // Không in lỗi gốc, địa chỉ có mật khẩu.
            .map_err(|_| "APP_HOST_DATABASE_URL không đúng dạng địa chỉ PostgreSQL".into())
    }

    async fn fetch(&self, sql: &'static str, id: &str) -> Result<Option<FileRow>, LookupError> {
        let row = sqlx::query(sql).bind(id).fetch_optional(&self.0).await?;
        Ok(row.map(read_row).transpose()?)
    }
}

fn read_row(row: PgRow) -> Result<FileRow, sqlx::Error> {
    Ok(FileRow {
        storage_key: row.try_get("storage_key")?,
        sha256: row.try_get("sha256")?,
        size_bytes: row.try_get("size_bytes")?,
        status: row.try_get("status")?,
    })
}

impl Lookup for PgLookup {
    fn by_item<'a>(&'a self, item_id: &'a str) -> LookupFuture<'a> {
        Box::pin(self.fetch(
            "select storage_key, sha256, size_bytes, status \
             from app_host_files where item_id = $1::uuid",
            item_id,
        ))
    }

    fn by_file<'a>(&'a self, file_id: &'a str) -> LookupFuture<'a> {
        Box::pin(self.fetch(
            "select storage_key, sha256, size_bytes, status \
             from app_host_files where file_id = $1::uuid limit 1",
            file_id,
        ))
    }
}
