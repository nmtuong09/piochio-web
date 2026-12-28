//! Biến môi trường, kiểm lúc khởi động.

use std::path::PathBuf;

pub struct Config {
    pub database_url: String,
    pub app_origin: String,
    pub preview_secret: String,
    pub storage_dir: PathBuf,
    pub port: u16,
}

impl Config {
    pub fn from_vars(get: impl Fn(&str) -> Option<String>) -> Result<Self, String> {
        let optional = |name: &str| get(name).filter(|value| !value.is_empty());
        let required = |name: &str| optional(name).ok_or_else(|| format!("thiếu biến {name}"));

        let database_url = required("APP_HOST_DATABASE_URL")?;
        let app_origin = required("APP_ORIGIN")?;
        if !is_origin(&app_origin) {
            return Err("APP_ORIGIN: chỉ ghi giao thức, tên máy và cổng, \
                        ví dụ https://example.com"
                .into());
        }
        let preview_secret = required("PREVIEW_SECRET")?;
        if preview_secret.chars().count() < 32 {
            return Err("PREVIEW_SECRET: cần ít nhất 32 ký tự".into());
        }
        let storage_dir = PathBuf::from(required("STORAGE_DIR")?);
        let port = match optional("PORT") {
            None => 4000,
            Some(value) => value
                .parse()
                .map_err(|_| "PORT: phải là số cổng".to_string())?,
        };
        Ok(Self {
            database_url,
            app_origin,
            preview_secret,
            storage_dir,
            port,
        })
    }
}

/// Giá trị này đi thẳng vào header CSP, nên chỉ nhận đúng dạng `http(s)://máy[:cổng]`:
/// không khoảng trắng, không `;`, `,`, `*`, không đường dẫn.
pub fn is_origin(value: &str) -> bool {
    let Some(rest) = value
        .strip_prefix("https://")
        .or_else(|| value.strip_prefix("http://"))
    else {
        return false;
    };
    let (host, port) = if let Some(ipv6) = rest.strip_prefix('[') {
        let Some((address, after)) = ipv6.split_once(']') else {
            return false;
        };
        if address.parse::<std::net::Ipv6Addr>().is_err() {
            return false;
        }
        match after.strip_prefix(':') {
            Some(port) => (None, Some(port)),
            None if after.is_empty() => (None, None),
            None => return false,
        }
    } else {
        match rest.split_once(':') {
            Some((host, port)) => (Some(host), Some(port)),
            None => (Some(rest), None),
        }
    };
    let host_ok = host.is_none_or(|host| {
        !host.is_empty()
            && host
                .bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'.' || b == b'-')
    });
    let port_ok = port.is_none_or(|port| {
        port.bytes().all(|b| b.is_ascii_digit()) && port.parse::<u16>().is_ok_and(|p| p > 0)
    });
    host_ok && port_ok
}
