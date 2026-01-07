//! Network Interception Module
//!
//! High-performance request/response interception and modification.

use napi::bindgen_prelude::*;
use std::collections::HashMap;

/// Request information for interception
#[derive(Clone)]
#[napi(object)]
pub struct RequestInfo {
    pub url: String,
    pub method: String,
    pub resource_type: String,
    pub source_url: String,
    pub headers: HashMap<String, String>,
}

/// Response modification result
#[derive(Clone)]
#[napi(object)]
pub struct InterceptionResult {
    /// Whether to block this request
    pub blocked: bool,
    /// Modified headers (if any)
    pub modified_headers: Option<HashMap<String, String>>,
    /// Reason for blocking
    pub block_reason: Option<String>,
}

/// Tracking domains to block
const TRACKING_DOMAINS: &[&str] = &[
    "google-analytics.com",
    "googletagmanager.com",
    "doubleclick.net",
    "facebook.net",
    "facebook.com/tr",
    "connect.facebook.net",
    "analytics.google.com",
    "hotjar.com",
    "mixpanel.com",
    "segment.io",
    "segment.com",
    "amplitude.com",
    "fullstory.com",
    "mouseflow.com",
    "crazyegg.com",
    "optimizely.com",
    "newrelic.com",
    "pingdom.com",
    "sentry.io",
    "bugsnag.com",
    "rollbar.com",
];

/// Check if a domain is a known tracker
fn is_tracking_domain(url: &str) -> bool {
    TRACKING_DOMAINS.iter().any(|domain| url.contains(domain))
}

/// Headers to remove for privacy
const HEADERS_TO_REMOVE: &[&str] = &[
    "x-client-data",
    "x-chrome-uma-enabled",
    "x-chrome-variations",
];

/// Process a network request and determine if it should be blocked/modified
#[napi]
pub fn intercept_request(request: RequestInfo) -> InterceptionResult {
    // Check for tracking domains
    if is_tracking_domain(&request.url) {
        return InterceptionResult {
            blocked: true,
            modified_headers: None,
            block_reason: Some("Tracking domain".to_string()),
        };
    }
    
    // Check ad blocker
    let blocked = super::should_block(
        request.url.clone(),
        request.source_url.clone(),
        request.resource_type.clone(),
    );
    
    if blocked {
        return InterceptionResult {
            blocked: true,
            modified_headers: None,
            block_reason: Some("Ad/tracker blocked".to_string()),
        };
    }
    
    // Modify headers for privacy
    let mut modified_headers = request.headers.clone();
    let mut was_modified = false;
    
    for header in HEADERS_TO_REMOVE {
        if modified_headers.remove(*header).is_some() {
            was_modified = true;
        }
    }
    
    // Remove referrer for cross-origin requests
    if !is_same_origin(&request.url, &request.source_url) {
        modified_headers.remove("referer");
        was_modified = true;
    }
    
    InterceptionResult {
        blocked: false,
        modified_headers: if was_modified { Some(modified_headers) } else { None },
        block_reason: None,
    }
}

/// Check if two URLs are same-origin
fn is_same_origin(url1: &str, url2: &str) -> bool {
    let parse1 = url::Url::parse(url1).ok();
    let parse2 = url::Url::parse(url2).ok();
    
    match (parse1, parse2) {
        (Some(u1), Some(u2)) => u1.host() == u2.host(),
        _ => false,
    }
}

/// Strip tracking parameters from URLs
#[napi]
pub fn clean_url(url: String) -> String {
    let tracking_params = [
        "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
        "fbclid", "gclid", "dclid", "msclkid",
        "mc_cid", "mc_eid",
        "ref", "ref_", "_ref",
        "affiliate", "aff_id",
    ];
    
    if let Ok(mut parsed) = url::Url::parse(&url) {
        let pairs: Vec<(String, String)> = parsed
            .query_pairs()
            .filter(|(key, _)| !tracking_params.contains(&key.as_ref()))
            .map(|(k, v)| (k.to_string(), v.to_string()))
            .collect();
        
        if pairs.is_empty() {
            parsed.set_query(None);
        } else {
            let query = pairs
                .iter()
                .map(|(k, v)| format!("{}={}", k, v))
                .collect::<Vec<_>>()
                .join("&");
            parsed.set_query(Some(&query));
        }
        
        parsed.to_string()
    } else {
        url
    }
}

/// Spoof referrer header
#[napi]
pub fn get_spoofed_referrer(target_url: String) -> Option<String> {
    // Return same-origin referrer only
    if let Ok(parsed) = url::Url::parse(&target_url) {
        Some(format!("{}://{}/", parsed.scheme(), parsed.host_str().unwrap_or("")))
    } else {
        None
    }
}

