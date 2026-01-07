//! Ghost Browser Core - High-performance Rust engine
//!
//! This crate provides the performance-critical components for Ghost Browser:
//! - Ad blocking (via adblock-rust)
//! - Network interception
//! - Fingerprint generation
//! - DNS-over-HTTPS
//! - VPN client integration

#[macro_use]
extern crate napi_derive;

pub mod ad_blocker;
pub mod fingerprint;
pub mod network;
pub mod dns;
pub mod protection;
pub mod utils;
pub mod llm;

use napi::bindgen_prelude::*;
use once_cell::sync::Lazy;
use parking_lot::RwLock;
use std::sync::Arc;

/// Global ad blocker instance
static AD_BLOCKER: Lazy<Arc<RwLock<ad_blocker::AdBlocker>>> = Lazy::new(|| {
    Arc::new(RwLock::new(ad_blocker::AdBlocker::new()))
});

/// Global protection stats
static STATS: Lazy<Arc<RwLock<ProtectionStats>>> = Lazy::new(|| {
    Arc::new(RwLock::new(ProtectionStats::default()))
});

#[derive(Default, Clone)]
#[napi(object)]
pub struct ProtectionStats {
    pub ads_blocked: u64,
    pub trackers_blocked: u64,
    pub scripts_analyzed: u64,
    pub threats_detected: u64,
    pub bandwidth_saved_bytes: u64,
}

#[napi]
pub fn get_stats() -> ProtectionStats {
    STATS.read().clone()
}

#[napi]
pub fn reset_stats() {
    let mut stats = STATS.write();
    *stats = ProtectionStats::default();
}

/// Initialize the Ghost Core engine
#[napi]
pub async fn initialize() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter("ghost_core=debug")
        .init();
    
    tracing::info!("Ghost Core initialized");
    
    // Load default filter lists
    let mut blocker = AD_BLOCKER.write();
    blocker.load_default_lists().await?;
    
    Ok(())
}

/// Check if a URL should be blocked
#[napi]
pub fn should_block(url: String, source_url: String, request_type: String) -> bool {
    let blocker = AD_BLOCKER.read();
    let blocked = blocker.check(&url, &source_url, &request_type);
    
    if blocked {
        let mut stats = STATS.write();
        stats.ads_blocked += 1;
    }
    
    blocked
}

/// Get a randomized browser fingerprint
#[napi]
pub fn generate_fingerprint() -> fingerprint::BrowserFingerprint {
    fingerprint::generate_random_fingerprint()
}

/// Get version info
#[napi]
pub fn get_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

