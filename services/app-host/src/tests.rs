use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::{AtomicU64, Ordering};

use axum::Router;
use axum::body::{Body, to_bytes};
use axum::http::{HeaderMap, Method, Request, StatusCode, header};
use base64::Engine as _;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use hmac::{Hmac, KeyInit, Mac};
use object_store::local::LocalFileSystem;
use sha2::Sha256;
use tower::ServiceExt as _;

use crate::config::{Config, is_origin};
use crate::shim::{self, SHIM};
use crate::token::Verifier;
use crate::{AppState, FileRow, Lookup, LookupFuture, MAX_FILE_BYTES, router};

const SECRET: &str = "test-secret-test-secret-test-secret!";
const ORIGIN: &str = "https://piochio.example";
const ITEM: &str = "018f0000-0000-7000-8000-0000000000aa";
const FILE: &str = "018f0000-0000-7000-8000-000000000001";
const SHA: &str = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const HTML: &str = "<!doctype html><html><head><title>g</title></head><body>game</body></html>";
const FUTURE: u64 = 4_102_444_800;

struct Fake(Option<FileRow>);

impl Lookup for Fake {
    fn by_item<'a>(&'a self, item_id: &'a str) -> LookupFuture<'a> {
        let row = self.0.clone().filter(|_| item_id == ITEM);
        Box::pin(async move { Ok(row) })
    }

    fn by_file<'a>(&'a self, file_id: &'a str) -> LookupFuture<'a> {
        let row = self.0.clone().filter(|_| file_id == FILE);
        Box::pin(async move { Ok(row) })
    }
}

struct Broken;

impl Lookup for Broken {
    fn by_item<'a>(&'a self, _: &'a str) -> LookupFuture<'a> {
        Box::pin(async { Err("mất database".into()) })
    }

    fn by_file<'a>(&'a self, id: &'a str) -> LookupFuture<'a> {
        self.by_item(id)
    }
}

/// Thư mục tạm: `root/storage` là kho, `root/secret.html` nằm ngoài kho.
struct Dir(PathBuf);

impl Dir {
    fn new() -> Self {
        static NEXT: AtomicU64 = AtomicU64::new(0);
        let root = std::env::temp_dir().join(format!(
            "app-host-test-{}-{}",
            std::process::id(),
            NEXT.fetch_add(1, Ordering::Relaxed)
        ));
        std::fs::create_dir_all(root.join("storage/games")).unwrap();
        std::fs::write(root.join("storage/games/a.html"), HTML).unwrap();
        std::fs::write(root.join("secret.html"), "SECRET").unwrap();
        Self(root)
    }

    fn app(&self, lookup: impl Lookup) -> Router {
        let store = LocalFileSystem::new_with_prefix(self.0.join("storage")).unwrap();
        router(AppState::new(Arc::new(lookup), Arc::new(store), ORIGIN, SECRET).unwrap())
    }
}

impl Drop for Dir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

fn row(status: &str) -> FileRow {
    FileRow {
        storage_key: "games/a.html".into(),
        sha256: SHA.into(),
        size_bytes: HTML.len() as i64,
        status: status.into(),
    }
}

fn sign_raw(secret: &str, payload: &str) -> String {
    let mut mac = Hmac::<Sha256>::new_from_slice(secret.as_bytes()).unwrap();
    mac.update(payload.as_bytes());
    format!(
        "{}.{}",
        URL_SAFE_NO_PAD.encode(payload),
        URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes())
    )
}

fn sign(expiry: u64) -> String {
    sign_raw(SECRET, &format!("{FILE}.{expiry}"))
}

async fn send(app: Router, request: Request<Body>) -> (StatusCode, HeaderMap, String) {
    let response = app.oneshot(request).await.unwrap();
    let (parts, body) = response.into_parts();
    let body = to_bytes(body, usize::MAX).await.unwrap();
    (
        parts.status,
        parts.headers,
        String::from_utf8(body.to_vec()).unwrap(),
    )
}

async fn get(app: Router, uri: &str) -> (StatusCode, HeaderMap, String) {
    send(app, Request::get(uri).body(Body::empty()).unwrap()).await
}

fn assert_security_headers(headers: &HeaderMap) {
    let expected = [
        ("content-type", "text/html; charset=utf-8".to_string()),
        (
            "content-security-policy",
            format!(
                "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src data: blob:; worker-src blob:; base-uri 'none'; form-action 'none'; frame-ancestors {ORIGIN}; sandbox allow-scripts allow-modals"
            ),
        ),
        ("x-content-type-options", "nosniff".to_string()),
        ("referrer-policy", "no-referrer".to_string()),
        ("cache-control", "no-cache".to_string()),
        ("etag", format!("\"{SHA}-{}\"", shim::SHIM_VERSION)),
    ];
    for (name, value) in expected {
        assert_eq!(headers.get(name).unwrap(), value.as_str(), "{name}");
    }
}

#[tokio::test]
async fn published_item_is_served_with_all_headers_and_shim() {
    let dir = Dir::new();
    let (status, headers, body) = get(
        dir.app(Fake(Some(row("published")))),
        &format!("/app/{ITEM}"),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_security_headers(&headers);
    assert_eq!(body, HTML.replace("<head>", &format!("<head>{SHIM}")));
}

#[tokio::test]
async fn draft_and_hidden_are_not_served_on_app() {
    let dir = Dir::new();
    for status in ["draft", "hidden"] {
        let (code, _, body) = get(dir.app(Fake(Some(row(status)))), &format!("/app/{ITEM}")).await;
        assert_eq!(code, StatusCode::NOT_FOUND, "{status}");
        assert!(body.is_empty());
    }
}

#[tokio::test]
async fn preview_serves_any_status() {
    let dir = Dir::new();
    for status in ["draft", "hidden", "published"] {
        let uri = format!("/preview/{}", sign(FUTURE));
        let (code, headers, _) = get(dir.app(Fake(Some(row(status)))), &uri).await;
        assert_eq!(code, StatusCode::OK, "{status}");
        assert_security_headers(&headers);
    }
}

#[tokio::test]
async fn bad_tokens_are_404() {
    let dir = Dir::new();
    let good = sign(FUTURE);
    let (payload, signature) = good.split_once('.').unwrap();
    let other_payload = URL_SAFE_NO_PAD.encode(format!("{FILE}.{}", FUTURE + 1));
    let tokens = [
        "abc".to_string(),
        payload.to_string(),
        format!("{payload}."),
        format!("{good}.x"),
        format!("{good}="),
        format!("{other_payload}.{signature}"),
        format!("{payload}.{}", &signature[..20]),
        sign_raw(
            "another-secret-another-secret-123456",
            &format!("{FILE}.{FUTURE}"),
        ),
        sign_raw(SECRET, FILE),
        sign_raw(SECRET, &format!("{FILE}.+{FUTURE}")),
        sign_raw(
            SECRET,
            &format!("{}.{FUTURE}", FILE.to_uppercase().replace('0', "A")),
        ),
        sign(1), // hết hạn
        "a".repeat(1000),
    ];
    for token in tokens {
        let (code, _, _) = get(
            dir.app(Fake(Some(row("published")))),
            &format!("/preview/{token}"),
        )
        .await;
        assert_eq!(code, StatusCode::NOT_FOUND, "{token}");
    }
}

#[test]
fn token_expiry_and_node_vector() {
    let verifier = Verifier::new(SECRET).unwrap();
    // Sinh bằng node:crypto, đúng cách `web` ký.
    let from_node = "MDE4ZjAwMDAtMDAwMC03MDAwLTgwMDAtMDAwMDAwMDAwMDAxLjQxMDI0NDQ4MDA.WI4ZsXRnT5f2DC-daCyo01U7HM55bZuqSFlFN9BcHuc";
    assert_eq!(
        verifier.verify(from_node, FUTURE - 1).as_deref(),
        Some(FILE)
    );
    assert_eq!(verifier.verify(from_node, FUTURE), None);
    assert_eq!(verifier.verify(from_node, FUTURE + 1), None);
}

#[tokio::test]
async fn storage_keys_cannot_escape() {
    let dir = Dir::new();
    let absolute = dir.0.join("secret.html").to_string_lossy().into_owned();
    let keys = [
        "../secret.html",
        "games/../../secret.html",
        "games/./a.html",
        "games//a.html",
        "/games/a.html",
        "..\\secret.html",
        "games\\..\\..\\secret.html",
        "C:/secret.html",
        "games/a.html\0",
        "",
        "..",
        absolute.as_str(),
    ];
    for key in keys {
        let mut bad = row("published");
        bad.storage_key = key.into();
        let (code, _, body) = get(dir.app(Fake(Some(bad))), &format!("/app/{ITEM}")).await;
        assert_eq!(code, StatusCode::NOT_FOUND, "{key:?}");
        assert!(!body.contains("SECRET"));
    }
    // Mã hóa phần trăm không được giải thành `..`.
    let mut encoded = row("published");
    encoded.storage_key = "%2e%2e/secret.html".into();
    let (code, _, _) = get(dir.app(Fake(Some(encoded))), &format!("/app/{ITEM}")).await;
    assert_eq!(code, StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn missing_file_and_oversize_are_404() {
    let dir = Dir::new();
    let uri = format!("/app/{ITEM}");

    let mut missing = row("published");
    missing.storage_key = "games/none.html".into();
    assert_eq!(
        get(dir.app(Fake(Some(missing))), &uri).await.0,
        StatusCode::NOT_FOUND
    );

    let mut declared = row("published");
    declared.size_bytes = MAX_FILE_BYTES as i64 + 1;
    assert_eq!(
        get(dir.app(Fake(Some(declared))), &uri).await.0,
        StatusCode::NOT_FOUND
    );

    // Database ghi nhỏ nhưng file thật quá lớn.
    let big = std::fs::File::create(dir.0.join("storage/games/a.html")).unwrap();
    big.set_len(MAX_FILE_BYTES + 1).unwrap();
    assert_eq!(
        get(dir.app(Fake(Some(row("published")))), &uri).await.0,
        StatusCode::NOT_FOUND
    );
    big.set_len(MAX_FILE_BYTES).unwrap();
    assert_eq!(
        get(dir.app(Fake(Some(row("published")))), &uri).await.0,
        StatusCode::OK
    );
}

#[tokio::test]
async fn if_none_match_gives_304_with_same_headers() {
    let dir = Dir::new();
    let etag = format!("\"{SHA}-{}\"", shim::SHIM_VERSION);
    for value in [etag.clone(), format!("\"x\", W/{etag}")] {
        let request = Request::get(format!("/app/{ITEM}"))
            .header(header::IF_NONE_MATCH, value)
            .body(Body::empty())
            .unwrap();
        let (code, headers, body) = send(dir.app(Fake(Some(row("published")))), request).await;
        assert_eq!(code, StatusCode::NOT_MODIFIED);
        assert_security_headers(&headers);
        assert!(body.is_empty());
    }
    // ETag của phiên bản đoạn chèn khác thì trả lại cả file.
    let request = Request::get(format!("/app/{ITEM}"))
        .header(header::IF_NONE_MATCH, format!("\"{SHA}-0\""))
        .body(Body::empty())
        .unwrap();
    let (code, _, _) = send(dir.app(Fake(Some(row("published")))), request).await;
    assert_eq!(code, StatusCode::OK);
    // Mục đã ẩn thì có ETag cũ cũng là 404.
    let request = Request::get(format!("/app/{ITEM}"))
        .header(header::IF_NONE_MATCH, etag)
        .body(Body::empty())
        .unwrap();
    let (code, _, _) = send(dir.app(Fake(Some(row("hidden")))), request).await;
    assert_eq!(code, StatusCode::NOT_FOUND);
}

#[tokio::test]
async fn healthz_and_everything_else() {
    let dir = Dir::new();
    let app = || dir.app(Fake(Some(row("published"))));
    assert_eq!(get(app(), "/healthz").await.0, StatusCode::OK);
    for uri in [
        "/",
        "/app",
        "/app/",
        "/app/not-a-uuid",
        "/app/%ff",
        "/preview/%ff",
        "/app/018f0000-0000-7000-8000-0000000000bb",
        &format!("/app/{ITEM}/x"),
        "/favicon.ico",
    ] {
        assert_eq!(get(app(), uri).await.0, StatusCode::NOT_FOUND, "{uri}");
    }
    for uri in ["/healthz", &format!("/app/{ITEM}")] {
        let request = Request::builder()
            .method(Method::POST)
            .uri(uri)
            .body(Body::empty())
            .unwrap();
        assert_eq!(send(app(), request).await.0, StatusCode::NOT_FOUND, "{uri}");
    }
}

#[tokio::test]
async fn database_error_is_500_without_detail() {
    let dir = Dir::new();
    let (code, _, body) = get(dir.app(Broken), &format!("/app/{ITEM}")).await;
    assert_eq!(code, StatusCode::INTERNAL_SERVER_ERROR);
    assert!(body.is_empty());
}

#[test]
fn shim_insertion() {
    // `|` đánh dấu chỗ đoạn chèn phải nằm.
    for case in [
        "<!doctype html><html><head>|<title>x</title></head></html>",
        "<!DOCTYPE html>\n<HTML lang=\"vi\">\n<HEAD data-a=\">\">|</HEAD>",
        "<!-- <head> --><!doctype html><head >|x",
        "<!--><head>|",
        "<head>|<script>\"<head>\"</script>",
        "\u{feff}<head>|",
        "<!doctype html>|<title>x</title>",
        "<!doctype html>|<html><body><header>h</header></body></html>",
        "<!doctype html>|<script>var s = '<head>';</script>",
        "|<html><body></body></html>",
        "|<p>no head</p>",
        "\u{feff}|<p>x</p>",
        "|<header>h</header>",
        "|<!-- chưa đóng <head>",
        "|",
    ] {
        let input = case.replace('|', "");
        let output = String::from_utf8(shim::insert(input.as_bytes())).unwrap();
        assert_eq!(output, case.replace('|', SHIM), "{case}");
    }
}

#[test]
fn origin_validation() {
    for good in [
        "http://localhost:3000",
        "https://piochio.vn",
        "http://127.0.0.1",
        "http://[::1]:3000",
    ] {
        assert!(is_origin(good), "{good}");
    }
    for bad in [
        "",
        "piochio.vn",
        "ftp://a",
        "https://",
        "https://a.vn/",
        "https://a.vn/x",
        "https://a.vn; script-src *",
        "https://a.vn https://b.vn",
        "https://*.a.vn",
        "https://a.vn:",
        "https://a.vn:0",
        "https://a.vn:99999",
        "https://a.vn:+80",
        "https://user@a.vn",
        "https://a.vn\r\n",
        "http://[::1",
        "http://[x]",
    ] {
        assert!(!is_origin(bad), "{bad:?}");
    }
}

#[test]
fn config_names_the_problem_variable() {
    let full = [
        ("APP_HOST_DATABASE_URL", "postgres://u:p@localhost/db"),
        ("APP_ORIGIN", ORIGIN),
        ("PREVIEW_SECRET", SECRET),
        ("STORAGE_DIR", "/data"),
    ];
    let load = |name: &str, value: Option<&str>| {
        Config::from_vars(|key| {
            if key == name {
                return value.map(Into::into);
            }
            full.iter()
                .find(|(k, _)| *k == key)
                .map(|(_, v)| (*v).into())
        })
    };
    assert_eq!(load("PORT", None).map(|c| c.port), Ok(4000));
    assert_eq!(load("PORT", Some("8080")).map(|c| c.port), Ok(8080));
    for (name, _) in full {
        for value in [None, Some("")] {
            assert!(load(name, value).err().unwrap().contains(name));
        }
    }
    for (name, value) in [
        ("APP_ORIGIN", "x"),
        ("PREVIEW_SECRET", "short"),
        ("PORT", "x"),
    ] {
        assert!(load(name, Some(value)).err().unwrap().contains(name));
    }
}
