//! DNS over HTTPS Module
//!
//! Encrypted DNS resolution to prevent ISP snooping.

use napi::bindgen_prelude::*;
use std::collections::HashMap;
use parking_lot::RwLock;
use once_cell::sync::Lazy;

/// DNS cache
static DNS_CACHE: Lazy<RwLock<HashMap<String, CachedDnsResult>>> = Lazy::new(|| {
    RwLock::new(HashMap::new())
});

#[derive(Clone)]
struct CachedDnsResult {
    addresses: Vec<String>,
    expires_at: std::time::Instant,
}

/// DNS providers
#[derive(Clone, Copy)]
#[napi]
pub enum DnsProvider {
    Cloudflare,
    Google,
    Quad9,
    NextDns,
}

impl DnsProvider {
    fn url(&self) -> &'static str {
        match self {
            DnsProvider::Cloudflare => "https://cloudflare-dns.com/dns-query",
            DnsProvider::Google => "https://dns.google/resolve",
            DnsProvider::Quad9 => "https://dns.quad9.net/dns-query",
            DnsProvider::NextDns => "https://dns.nextdns.io",
        }
    }
}

/// DNS resolution result
#[derive(Clone)]
#[napi(object)]
pub struct DnsResult {
    pub success: bool,
    pub addresses: Vec<String>,
    pub provider: String,
    pub cached: bool,
}

/// Resolve a domain using DNS over HTTPS
#[napi]
pub async fn resolve_dns(domain: String, provider: Option<DnsProvider>) -> Result<DnsResult> {
    let provider = provider.unwrap_or(DnsProvider::Cloudflare);
    
    // Check cache first
    {
        let cache = DNS_CACHE.read();
        if let Some(cached) = cache.get(&domain) {
            if cached.expires_at > std::time::Instant::now() {
                return Ok(DnsResult {
                    success: true,
                    addresses: cached.addresses.clone(),
                    provider: format!("{:?}", provider),
                    cached: true,
                });
            }
        }
    }
    
    // Perform DoH query
    let client = reqwest::Client::new();
    let url = format!("{}?name={}&type=A", provider.url(), domain);
    
    let response = client
        .get(&url)
        .header("Accept", "application/dns-json")
        .send()
        .await
        .map_err(|e| Error::from_reason(format!("DNS query failed: {}", e)))?;
    
    let json: serde_json::Value = response
        .json()
        .await
        .map_err(|e| Error::from_reason(format!("Failed to parse DNS response: {}", e)))?;
    
    let addresses: Vec<String> = json["Answer"]
        .as_array()
        .map(|arr| {
            arr.iter()
                .filter_map(|a| a["data"].as_str().map(|s| s.to_string()))
                .collect()
        })
        .unwrap_or_default();
    
    // Cache the result
    if !addresses.is_empty() {
        let mut cache = DNS_CACHE.write();
        cache.insert(domain.clone(), CachedDnsResult {
            addresses: addresses.clone(),
            expires_at: std::time::Instant::now() + std::time::Duration::from_secs(300),
        });
    }
    
    Ok(DnsResult {
        success: !addresses.is_empty(),
        addresses,
        provider: format!("{:?}", provider),
        cached: false,
    })
}

/// Clear DNS cache
#[napi]
pub fn clear_dns_cache() {
    let mut cache = DNS_CACHE.write();
    cache.clear();
}

/// Get DNS cache stats
#[napi]
pub fn get_dns_cache_stats() -> HashMap<String, u32> {
    let cache = DNS_CACHE.read();
    let mut stats = HashMap::new();
    stats.insert("entries".to_string(), cache.len() as u32);
    stats
}

