//! Trả file HTML của game từ tên miền khác trang chính. File là mã không đáng tin.
//! Không ghi token, đường dẫn thật hay chuỗi truy vấn vào nhật ký.

#![forbid(unsafe_code)]
#![cfg_attr(not(test), deny(clippy::unwrap_used))]

mod config;
mod lookup;
mod shim;
#[cfg(test)]
mod tests;
mod token;

use std::sync::Arc;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Instant, SystemTime, UNIX_EPOCH};

use axum::Router;
use axum::body::Body;
use axum::extract::rejection::PathRejection;
use axum::extract::{MatchedPath, Path, Request, State};
use axum::http::{HeaderMap, HeaderValue, StatusCode, header};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use object_store::{ObjectStore, ObjectStoreExt as _};

pub use config::Config;
pub use lookup::{FileRow, Lookup, LookupError, LookupFuture, PgLookup};
use token::Verifier;

/// Giới hạn file, tính trên file gốc, chưa kể đoạn chèn.
pub const MAX_FILE_BYTES: u64 = 20 * 1024 * 1024;

#[derive(Clone)]
pub struct AppState {
    lookup: Arc<dyn Lookup>,
    store: Arc<dyn ObjectStore>,
    csp: HeaderValue,
    verifier: Verifier,
}

impl AppState {
    pub fn new(
        lookup: Arc<dyn Lookup>,
        store: Arc<dyn ObjectStore>,
        app_origin: &str,
        preview_secret: &str,
    ) -> Result<Self, String> {
        if !config::is_origin(app_origin) {
            return Err("APP_ORIGIN không đúng dạng".into());
        }
        // Chép nguyên mục 10 của thiết kế kiến trúc. Bỏ bớt phần nào là game hỏng.
        let csp = format!(
            "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; \
             style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; \
             font-src data:; connect-src data: blob:; worker-src blob:; base-uri 'none'; \
             form-action 'none'; frame-ancestors {app_origin}; sandbox allow-scripts allow-modals"
        );
        Ok(Self {
            lookup,
            store,
            csp: HeaderValue::from_str(&csp).map_err(|_| "APP_ORIGIN không đúng dạng")?,
            verifier: Verifier::new(preview_secret)?,
        })
    }
}

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/app/{item_id}", get(published))
        .route("/preview/{token}", get(preview))
        .route("/healthz", get(async || StatusCode::OK))
        .fallback(async || StatusCode::NOT_FOUND)
        .method_not_allowed_fallback(async || StatusCode::NOT_FOUND)
        .layer(middleware::from_fn(log_request))
        .with_state(state)
}

/// Mỗi yêu cầu một dòng. Chỉ ghi đường dẫn mẫu, không ghi đường dẫn thật vì có token.
async fn log_request(request: Request, next: Next) -> Response {
    static NEXT_ID: AtomicU64 = AtomicU64::new(1);
    let request_id = NEXT_ID.fetch_add(1, Ordering::Relaxed);
    let route = request.extensions().get::<MatchedPath>().cloned();
    let started = Instant::now();
    let response = next.run(request).await;
    tracing::info!(
        request_id,
        route = route.as_ref().map_or("-", MatchedPath::as_str),
        status = response.status().as_u16(),
        ms = started.elapsed().as_millis() as u64,
    );
    response
}

type PathParam = Result<Path<String>, PathRejection>;

async fn published(State(state): State<AppState>, id: PathParam, headers: HeaderMap) -> Response {
    let Ok(Path(item_id)) = id else {
        return not_found();
    };
    if !lookup::is_uuid(&item_id) {
        return not_found();
    }
    let found = state.lookup.by_item(&item_id).await;
    match found {
        Ok(Some(row)) if row.status == "published" => serve(&state, row, &headers).await,
        Ok(_) => not_found(),
        Err(error) => lookup_failed(&*error),
    }
}

async fn preview(State(state): State<AppState>, token: PathParam, headers: HeaderMap) -> Response {
    let Ok(Path(token)) = token else {
        return not_found();
    };
    // Đồng hồ trước 1970 thì coi như mọi link đã hết hạn.
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(u64::MAX, |d| d.as_secs());
    let Some(file_id) = state.verifier.verify(&token, now) else {
        return not_found();
    };
    match state.lookup.by_file(&file_id).await {
        Ok(Some(row)) => serve(&state, row, &headers).await,
        Ok(None) => not_found(),
        Err(error) => lookup_failed(&*error),
    }
}

async fn serve(state: &AppState, row: FileRow, request: &HeaderMap) -> Response {
    let Some(path) = safe_path(&row.storage_key) else {
        tracing::warn!("storage_key không an toàn");
        return not_found();
    };
    if !u64::try_from(row.size_bytes).is_ok_and(|size| size <= MAX_FILE_BYTES) {
        return not_found();
    }
    if row.sha256.len() != 64 || !row.sha256.bytes().all(|b| b.is_ascii_hexdigit()) {
        return not_found();
    }
    let etag = format!("\"{}-{}\"", row.sha256, shim::SHIM_VERSION);
    let Ok(etag_value) = HeaderValue::from_str(&etag) else {
        return not_found();
    };

    let mut response = if matches_etag(request, &etag) {
        StatusCode::NOT_MODIFIED.into_response()
    } else {
        let file = match state.store.get(&path).await {
            Ok(file) => file,
            Err(error) => return storage_failed(error),
        };
        // Không tin riêng `size_bytes` trong database: xem cỡ thật trước khi đọc vào bộ nhớ.
        if file.meta.size > MAX_FILE_BYTES {
            return not_found();
        }
        match file.bytes().await {
            Ok(bytes) => Body::from(shim::insert(&bytes)).into_response(),
            Err(error) => return storage_failed(error),
        }
    };

    let headers = response.headers_mut();
    headers.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("text/html; charset=utf-8"),
    );
    headers.insert(header::CONTENT_SECURITY_POLICY, state.csp.clone());
    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    headers.insert(
        header::REFERRER_POLICY,
        HeaderValue::from_static("no-referrer"),
    );
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-cache"));
    headers.insert(header::ETAG, etag_value);
    response
}

/// Chỉ nhận đường dẫn tương đối gồm các đoạn bình thường, cách nhau bằng `/`.
fn safe_path(key: &str) -> Option<object_store::path::Path> {
    let unsafe_char = |c: char| c == '\\' || c == ':' || c.is_control();
    if key.contains(unsafe_char) || key.split('/').any(|s| matches!(s, "" | "." | "..")) {
        return None;
    }
    object_store::path::Path::parse(key).ok()
}

/// `If-None-Match` so sánh yếu: bỏ tiền tố `W/`.
fn matches_etag(request: &HeaderMap, etag: &str) -> bool {
    request
        .get_all(header::IF_NONE_MATCH)
        .iter()
        .filter_map(|value| value.to_str().ok())
        .flat_map(|value| value.split(','))
        .map(str::trim)
        .any(|tag| tag == "*" || tag.strip_prefix("W/").unwrap_or(tag) == etag)
}

fn not_found() -> Response {
    StatusCode::NOT_FOUND.into_response()
}

fn lookup_failed(error: &(dyn std::error::Error + Send + Sync)) -> Response {
    tracing::error!(%error, "không đọc được app_host_files");
    StatusCode::INTERNAL_SERVER_ERROR.into_response()
}

fn storage_failed(error: object_store::Error) -> Response {
    if matches!(error, object_store::Error::NotFound { .. }) {
        tracing::warn!("có dòng trong database nhưng không có file trong kho");
        return not_found();
    }
    tracing::error!(%error, "không đọc được kho file");
    StatusCode::INTERNAL_SERVER_ERROR.into_response()
}
