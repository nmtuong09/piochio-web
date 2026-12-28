//! Khung `sandbox="allow-scripts"` không có `allow-same-origin`, nên đọc `window.localStorage`
//! là báo lỗi. Chèn đoạn thay bằng bản lưu tạm trong bộ nhớ, chạy trước mọi mã của game.
//! Đoạn này cũng báo cho trang chính là file đã tới, vì sự kiện `load` của khung có cả khi lỗi.

/// Nằm trong ETag. Sửa `SHIM` thì phải tăng số này, không thì trình duyệt giữ bản cũ.
pub const SHIM_VERSION: &str = "2";

pub const SHIM: &str = r#"<script>(function () {
  if (window.parent !== window) window.parent.postMessage({ type: "piochio:served" }, "*");
  function memoryStorage() {
    var data = new Map();
    var methods = {
      getItem: function (key) { key = String(key); return data.has(key) ? data.get(key) : null; },
      setItem: function (key, value) { data.set(String(key), String(value)); },
      removeItem: function (key) { data.delete(String(key)); },
      clear: function () { data.clear(); },
      key: function (index) { var k = Array.from(data.keys())[index]; return k === undefined ? null : k; },
      get length() { return data.size; }
    };
    var target = Object.create(methods);
    return new Proxy(target, {
      get: function (t, p) { return p in t || !data.has(p) ? Reflect.get(t, p) : data.get(p); },
      set: function (t, p, v) { if (typeof p === "string") data.set(p, String(v)); return true; },
      has: function (t, p) { return data.has(p) || p in t; },
      deleteProperty: function (t, p) { data.delete(p); return true; },
      ownKeys: function () { return Array.from(data.keys()); },
      getOwnPropertyDescriptor: function (t, p) {
        if (!data.has(p)) return undefined;
        return { value: data.get(p), writable: true, enumerable: true, configurable: true };
      }
    });
  }
  ["localStorage", "sessionStorage"].forEach(function (name) {
    try {
      Object.defineProperty(window, name, { configurable: true, enumerable: true, value: memoryStorage() });
    } catch (error) {}
  });
})();</script>"#;

pub fn insert(html: &[u8]) -> Vec<u8> {
    let at = insertion_point(html);
    let mut out = Vec::with_capacity(html.len() + SHIM.len());
    out.extend_from_slice(&html[..at]);
    out.extend_from_slice(SHIM.as_bytes());
    out.extend_from_slice(&html[at..]);
    out
}

/// Chỉ đọc phần mở đầu (BOM, khoảng trắng, chú thích, doctype, `<html>`), nên chữ `<head>`
/// nằm trong chú thích hay trong script không đánh lừa được.
/// Có `<head>` thì chèn ngay sau nó. Không có thì sau doctype, không có doctype thì đầu file.
fn insertion_point(html: &[u8]) -> usize {
    let start = if html.starts_with(b"\xEF\xBB\xBF") {
        3
    } else {
        0
    };
    let mut fallback = start;
    let mut at = start;
    loop {
        while html.get(at).is_some_and(u8::is_ascii_whitespace) {
            at += 1;
        }
        let rest = &html[at..];
        let end = if rest.starts_with(b"<!--") {
            // Tìm từ vị trí 2 để `<!-->` cũng được tính là đã đóng.
            find(&rest[2..], b"-->").map(|i| i + 5)
        } else if rest.starts_with(b"<!") || rest.starts_with(b"<?") {
            let end = tag_end(rest);
            if starts_with_ignore_case(rest, b"<!doctype") {
                fallback = end.map_or(fallback, |end| at + end);
            }
            end
        } else if is_tag(rest, b"<html") {
            tag_end(rest)
        } else if is_tag(rest, b"<head") {
            return tag_end(rest).map_or(fallback, |end| at + end);
        } else {
            None
        };
        match end {
            Some(end) => at += end,
            None => return fallback,
        }
    }
}

fn starts_with_ignore_case(text: &[u8], prefix: &[u8]) -> bool {
    text.get(..prefix.len())
        .is_some_and(|head| head.eq_ignore_ascii_case(prefix))
}

/// `<head` phải theo sau bởi khoảng trắng, `/` hoặc `>`, để không nhầm với `<header>`.
fn is_tag(text: &[u8], name: &[u8]) -> bool {
    starts_with_ignore_case(text, name)
        && text
            .get(name.len())
            .is_some_and(|&b| b.is_ascii_whitespace() || b == b'/' || b == b'>')
}

/// Vị trí ngay sau `>` đóng thẻ, bỏ qua `>` nằm trong giá trị thuộc tính có nháy.
fn tag_end(tag: &[u8]) -> Option<usize> {
    let mut quote = None;
    let mut previous = 0;
    for (i, &b) in tag.iter().enumerate() {
        match quote {
            Some(q) if b == q => quote = None,
            Some(_) => {}
            // Nháy chỉ mở giá trị khi đứng sau `=`.
            None if (b == b'"' || b == b'\'') && previous == b'=' => quote = Some(b),
            None if b == b'>' => return Some(i + 1),
            None => {}
        }
        if !b.is_ascii_whitespace() {
            previous = b;
        }
    }
    None
}

fn find(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    haystack.windows(needle.len()).position(|w| w == needle)
}
