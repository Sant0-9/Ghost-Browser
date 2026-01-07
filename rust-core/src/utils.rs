//! Utility functions

use napi::bindgen_prelude::*;

/// Check if a URL is valid
#[napi]
pub fn is_valid_url(url: String) -> bool {
    url::Url::parse(&url).is_ok()
}

/// Extract domain from URL
#[napi]
pub fn extract_domain(url: String) -> Option<String> {
    url::Url::parse(&url)
        .ok()
        .and_then(|u| u.host_str().map(|s| s.to_string()))
}

/// Check if URL is HTTPS
#[napi]
pub fn is_https(url: String) -> bool {
    url::Url::parse(&url)
        .map(|u| u.scheme() == "https")
        .unwrap_or(false)
}

/// Generate a random session ID
#[napi]
pub fn generate_session_id() -> String {
    use rand::Rng;
    let mut rng = rand::thread_rng();
    let bytes: [u8; 16] = rng.gen();
    base64::encode(bytes)
}

/// Hash a string using SHA-256
#[napi]
pub fn hash_string(input: String) -> String {
    use ring::digest::{digest, SHA256};
    let hash = digest(&SHA256, input.as_bytes());
    base64::encode(hash.as_ref())
}

/// Sanitize a filename
#[napi]
pub fn sanitize_filename(name: String) -> String {
    name.chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            _ => c,
        })
        .collect()
}

/// Format bytes to human readable
#[napi]
pub fn format_bytes(bytes: u64) -> String {
    const KB: u64 = 1024;
    const MB: u64 = KB * 1024;
    const GB: u64 = MB * 1024;
    
    if bytes >= GB {
        format!("{:.2} GB", bytes as f64 / GB as f64)
    } else if bytes >= MB {
        format!("{:.2} MB", bytes as f64 / MB as f64)
    } else if bytes >= KB {
        format!("{:.2} KB", bytes as f64 / KB as f64)
    } else {
        format!("{} B", bytes)
    }
}

