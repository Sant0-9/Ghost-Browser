//! LLM Integration Module
//!
//! Provides AI-powered analysis capabilities:
//! - Local inference via llama.cpp
//! - Cloud API fallback (OpenAI/Anthropic)
//! - Code pattern analysis
//! - Phishing detection
//! - Dynamic bypass generation

use napi::bindgen_prelude::*;
use std::collections::HashMap;

/// Analysis result from LLM
#[derive(Clone)]
#[napi(object)]
pub struct AnalysisResult {
    /// Threat level assessment
    pub threat_level: String, // "safe" | "suspicious" | "malicious"
    /// Confidence score (0-1)
    pub confidence: f64,
    /// Detected patterns
    pub detected_patterns: Vec<String>,
    /// Suggested bypass code (if applicable)
    pub suggested_bypass: Option<String>,
    /// Human-readable explanation
    pub explanation: String,
}

/// Known malicious patterns
const MALICIOUS_PATTERNS: &[(&str, &str)] = &[
    (r"debugger\s*;", "Debugger trap detected"),
    (r"devtools", "DevTools detection code"),
    (r"outerWidth\s*-\s*innerWidth", "Window size DevTools detection"),
    (r"__REACT_DEVTOOLS", "React DevTools detection"),
    (r"console\.\w+\s*=", "Console override detected"),
    (r"setInterval.*debugger", "Interval-based debugger trap"),
    (r"adblock", "Adblock detection code"),
    (r"disable.*adblocker", "Adblock warning"),
    (r"please\s+wait", "Artificial delay"),
    (r"countdown", "Countdown timer"),
];

/// Phishing indicators
const PHISHING_INDICATORS: &[(&str, f64)] = &[
    ("login", 0.1),
    ("password", 0.15),
    ("credit", 0.2),
    ("card", 0.15),
    ("bank", 0.2),
    ("verify", 0.1),
    ("account", 0.1),
    ("urgent", 0.15),
    ("suspended", 0.2),
    ("confirm", 0.1),
    ("update", 0.05),
    ("secure", 0.05),
];

/// Analyze JavaScript code for threats
#[napi]
pub fn analyze_script(code: String) -> AnalysisResult {
    let code_lower = code.to_lowercase();
    let mut detected_patterns = Vec::new();
    let mut threat_score = 0.0;
    
    // Check for malicious patterns
    for (pattern, description) in MALICIOUS_PATTERNS {
        let re = regex::Regex::new(pattern).unwrap_or_else(|_| regex::Regex::new("^$").unwrap());
        if re.is_match(&code_lower) {
            detected_patterns.push(description.to_string());
            threat_score += 0.2;
        }
    }
    
    // Determine threat level
    let threat_level = if threat_score >= 0.6 {
        "malicious"
    } else if threat_score >= 0.2 {
        "suspicious"
    } else {
        "safe"
    };
    
    // Generate bypass suggestion
    let suggested_bypass = if !detected_patterns.is_empty() {
        Some(generate_bypass(&detected_patterns))
    } else {
        None
    };
    
    AnalysisResult {
        threat_level: threat_level.to_string(),
        confidence: (0.7 + threat_score * 0.3).min(1.0),
        detected_patterns,
        suggested_bypass,
        explanation: format!(
            "Script analysis complete. Threat level: {}. {} patterns detected.",
            threat_level,
            detected_patterns.len()
        ),
    }
}

/// Analyze a URL for phishing indicators
#[napi]
pub fn analyze_url_for_phishing(url: String, page_title: Option<String>, page_content: Option<String>) -> AnalysisResult {
    let mut score = 0.0;
    let mut detected_patterns = Vec::new();
    
    let url_lower = url.to_lowercase();
    let title_lower = page_title.unwrap_or_default().to_lowercase();
    let content_lower = page_content.unwrap_or_default().to_lowercase();
    
    // Check URL structure
    if url_lower.contains("login") || url_lower.contains("signin") {
        score += 0.1;
        detected_patterns.push("Login URL".to_string());
    }
    
    // Check for suspicious TLDs
    let suspicious_tlds = [".xyz", ".top", ".club", ".online", ".site", ".work"];
    for tld in suspicious_tlds {
        if url_lower.ends_with(tld) {
            score += 0.2;
            detected_patterns.push(format!("Suspicious TLD: {}", tld));
        }
    }
    
    // Check for IP address in URL
    let ip_regex = regex::Regex::new(r"\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}").unwrap();
    if ip_regex.is_match(&url) {
        score += 0.3;
        detected_patterns.push("IP address in URL".to_string());
    }
    
    // Check page content for phishing indicators
    let combined_content = format!("{} {}", title_lower, content_lower);
    for (indicator, weight) in PHISHING_INDICATORS {
        if combined_content.contains(indicator) {
            score += weight;
        }
    }
    
    // Multiple sensitive keywords increase suspicion
    let sensitive_count = PHISHING_INDICATORS
        .iter()
        .filter(|(ind, _)| combined_content.contains(ind))
        .count();
    
    if sensitive_count >= 5 {
        score += 0.3;
        detected_patterns.push("Multiple sensitive keywords".to_string());
    }
    
    let threat_level = if score >= 0.6 {
        "malicious"
    } else if score >= 0.3 {
        "suspicious"
    } else {
        "safe"
    };
    
    AnalysisResult {
        threat_level: threat_level.to_string(),
        confidence: (0.5 + score * 0.5).min(1.0),
        detected_patterns,
        suggested_bypass: None,
        explanation: format!(
            "Phishing analysis complete. Risk score: {:.0}%. {}",
            score * 100.0,
            if score >= 0.3 { "Exercise caution." } else { "Site appears safe." }
        ),
    }
}

/// Generate bypass code for detected patterns
fn generate_bypass(patterns: &[String]) -> String {
    let mut bypass_parts = Vec::new();
    
    for pattern in patterns {
        if pattern.contains("Debugger") {
            bypass_parts.push(
                "// Disable debugger traps\nconst OrigFunc = Function; window.Function = function(...a) { if(a.length) a[a.length-1] = String(a[a.length-1]).replace(/debugger/gi,''); return OrigFunc.apply(this,a); };"
            );
        }
        if pattern.contains("DevTools") {
            bypass_parts.push(
                "// Hide DevTools\nObject.defineProperty(window,'outerWidth',{get:()=>innerWidth}); Object.defineProperty(window,'outerHeight',{get:()=>innerHeight});"
            );
        }
        if pattern.contains("Adblock") || pattern.contains("warning") {
            bypass_parts.push(
                "// Remove adblock warnings\nsetInterval(()=>document.querySelectorAll('[class*=\"adblock\"],[class*=\"ad-block\"]').forEach(e=>e.remove()),500);"
            );
        }
        if pattern.contains("delay") || pattern.contains("Countdown") {
            bypass_parts.push(
                "// Skip delays\nconst origST=setTimeout; window.setTimeout=(f,d,...a)=>origST(f,Math.min(d||0,10),...a);"
            );
        }
    }
    
    // Deduplicate
    let unique: Vec<&str> = bypass_parts.into_iter().collect::<std::collections::HashSet<_>>().into_iter().collect();
    
    format!("(function(){{ {} }})();", unique.join("\n"))
}

/// LLM Configuration
#[derive(Clone)]
#[napi(object)]
pub struct LLMConfig {
    /// Use local model (Ollama/llama.cpp)
    pub use_local: bool,
    /// Local model name
    pub local_model: String,
    /// Cloud provider (openai/anthropic)
    pub cloud_provider: Option<String>,
    /// API key for cloud provider
    pub api_key: Option<String>,
}

/// Initialize LLM engine
#[napi]
pub async fn initialize_llm(_config: LLMConfig) -> Result<bool> {
    // In production, this would:
    // 1. Load local model if use_local is true
    // 2. Validate cloud API key if provided
    // 3. Perform a test inference
    
    tracing::info!("LLM engine initialized (stub)");
    Ok(true)
}

/// Query LLM for code analysis (stub - would use actual LLM in production)
#[napi]
pub async fn query_llm(prompt: String) -> Result<String> {
    // This is a stub - in production, this would:
    // 1. Send prompt to local Ollama/llama.cpp server
    // 2. Or call OpenAI/Anthropic API
    // 3. Parse and return the response
    
    // For now, return a helpful placeholder
    Ok(format!(
        "Analysis of input:\n\nThe code appears to contain web protection bypass logic. \
        Key observations:\n- Pattern matching detected\n- DOM manipulation present\n\n\
        Prompt received: {} characters",
        prompt.len()
    ))
}

/// Summarize page content using LLM
#[napi]
pub async fn summarize_content(content: String, max_length: Option<u32>) -> Result<String> {
    let max_len = max_length.unwrap_or(500) as usize;
    
    // Simple extractive summary (in production, would use LLM)
    let sentences: Vec<&str> = content.split(|c| c == '.' || c == '!' || c == '?')
        .filter(|s| s.len() > 20)
        .take(5)
        .collect();
    
    let summary = sentences.join(". ");
    
    if summary.len() > max_len {
        Ok(format!("{}...", &summary[..max_len]))
    } else {
        Ok(summary)
    }
}

