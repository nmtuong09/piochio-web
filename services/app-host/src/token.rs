//! Link xem trước: `base64url(payload).base64url(HMAC-SHA256(secret, payload))`,
//! payload là `<file_id>.<hạn, giây unix>`. `web` ký, ở đây chỉ kiểm.

use base64::Engine as _;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use hmac::{Hmac, KeyInit, Mac};
use sha2::Sha256;

use crate::lookup::is_uuid;

const MAX_TOKEN_LEN: usize = 256;

#[derive(Clone)]
pub struct Verifier(Hmac<Sha256>);

impl Verifier {
    pub fn new(secret: &str) -> Result<Self, String> {
        Hmac::<Sha256>::new_from_slice(secret.as_bytes())
            .map(Self)
            .map_err(|_| "PREVIEW_SECRET không dùng được".into())
    }

    /// Trả `file_id` khi chữ ký đúng và `now < hạn`.
    pub fn verify(&self, token: &str, now: u64) -> Option<String> {
        if token.len() > MAX_TOKEN_LEN {
            return None;
        }
        let (payload, signature) = token.split_once('.')?;
        let payload = URL_SAFE_NO_PAD.decode(payload).ok()?;
        let signature = URL_SAFE_NO_PAD.decode(signature).ok()?;

        let mut mac = self.0.clone();
        mac.update(&payload);
        // `verify_slice` so sánh trong thời gian cố định.
        mac.verify_slice(&signature).ok()?;

        let (file_id, expiry) = std::str::from_utf8(&payload).ok()?.split_once('.')?;
        if !is_uuid(file_id) || !expiry.bytes().all(|b| b.is_ascii_digit()) {
            return None;
        }
        (now < expiry.parse::<u64>().ok()?).then(|| file_id.to_owned())
    }
}
