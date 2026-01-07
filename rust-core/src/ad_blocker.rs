//! Ad Blocker module using adblock-rust
//!
//! High-performance ad and tracker blocking with support for:
//! - EasyList and EasyPrivacy
//! - Custom filter rules
//! - Network request blocking
//! - Cosmetic filtering

use adblock::engine::Engine;
use adblock::lists::{FilterSet, ParseOptions};
use adblock::request::Request;
use napi::bindgen_prelude::*;
use std::collections::HashSet;

/// Default filter list URLs
const EASYLIST_URL: &str = "https://easylist.to/easylist/easylist.txt";
const EASYPRIVACY_URL: &str = "https://easylist.to/easylist/easyprivacy.txt";
const PETER_LOWE_URL: &str = "https://pgl.yoyo.org/adservers/serverlist.php?hostformat=adblockplus&showintro=0";

pub struct AdBlocker {
    engine: Engine,
    custom_rules: HashSet<String>,
    enabled: bool,
}

impl AdBlocker {
    pub fn new() -> Self {
        let filter_set = FilterSet::new(true);
        let engine = Engine::from_filter_set(filter_set, true);
        
        Self {
            engine,
            custom_rules: HashSet::new(),
            enabled: true,
        }
    }
    
    /// Load default filter lists from the web
    pub async fn load_default_lists(&mut self) -> Result<()> {
        tracing::info!("Loading default ad block filter lists...");
        
        let mut filter_set = FilterSet::new(true);
        
        // Load EasyList
        if let Ok(easylist) = Self::fetch_list(EASYLIST_URL).await {
            filter_set.add_filters(&easylist.lines().collect::<Vec<_>>(), ParseOptions::default());
            tracing::info!("Loaded EasyList");
        }
        
        // Load EasyPrivacy
        if let Ok(easyprivacy) = Self::fetch_list(EASYPRIVACY_URL).await {
            filter_set.add_filters(&easyprivacy.lines().collect::<Vec<_>>(), ParseOptions::default());
            tracing::info!("Loaded EasyPrivacy");
        }
        
        // Load Peter Lowe's list
        if let Ok(peter_lowe) = Self::fetch_list(PETER_LOWE_URL).await {
            filter_set.add_filters(&peter_lowe.lines().collect::<Vec<_>>(), ParseOptions::default());
            tracing::info!("Loaded Peter Lowe's ad list");
        }
        
        self.engine = Engine::from_filter_set(filter_set, true);
        
        tracing::info!("Ad blocker filter lists loaded successfully");
        Ok(())
    }
    
    /// Fetch a filter list from URL
    async fn fetch_list(url: &str) -> Result<String> {
        let response = reqwest::get(url)
            .await
            .map_err(|e| Error::from_reason(format!("Failed to fetch filter list: {}", e)))?;
        
        response.text()
            .await
            .map_err(|e| Error::from_reason(format!("Failed to read filter list: {}", e)))
    }
    
    /// Load filter rules from a string
    pub fn load_rules(&mut self, rules: &str) {
        let mut filter_set = FilterSet::new(true);
        filter_set.add_filters(&rules.lines().collect::<Vec<_>>(), ParseOptions::default());
        self.engine = Engine::from_filter_set(filter_set, true);
    }
    
    /// Add a custom rule
    pub fn add_rule(&mut self, rule: String) {
        self.custom_rules.insert(rule.clone());
        // Rebuild engine with new rule
        let mut filter_set = FilterSet::new(true);
        filter_set.add_filters(&self.custom_rules.iter().map(|s| s.as_str()).collect::<Vec<_>>(), ParseOptions::default());
        self.engine = Engine::from_filter_set(filter_set, true);
    }
    
    /// Check if a request should be blocked
    pub fn check(&self, url: &str, source_url: &str, request_type: &str) -> bool {
        if !self.enabled {
            return false;
        }
        
        let request = Request::new(url, source_url, request_type).unwrap_or_else(|_| {
            Request::new(url, source_url, "other").unwrap()
        });
        
        let result = self.engine.check_network_request(&request);
        result.matched
    }
    
    /// Get cosmetic filters for a URL
    pub fn get_cosmetic_filters(&self, url: &str) -> Vec<String> {
        let result = self.engine.url_cosmetic_resources(url);
        result.injected_script.lines().map(|s| s.to_string()).collect()
    }
    
    /// Enable/disable the blocker
    pub fn set_enabled(&mut self, enabled: bool) {
        self.enabled = enabled;
    }
}

impl Default for AdBlocker {
    fn default() -> Self {
        Self::new()
    }
}

/// NAPI exports for ad blocker functions

#[napi]
pub fn add_custom_rule(rule: String) {
    let mut blocker = super::AD_BLOCKER.write();
    blocker.add_rule(rule);
}

#[napi]
pub fn set_ad_blocker_enabled(enabled: bool) {
    let mut blocker = super::AD_BLOCKER.write();
    blocker.set_enabled(enabled);
}

#[napi]
pub fn get_cosmetic_filters(url: String) -> Vec<String> {
    let blocker = super::AD_BLOCKER.read();
    blocker.get_cosmetic_filters(&url)
}

