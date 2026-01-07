//! Browser Fingerprint Spoofing
//!
//! Generates randomized but consistent browser fingerprints to prevent tracking.
//! Randomizes: Canvas, WebGL, Audio, Fonts, Navigator properties, etc.

use napi::bindgen_prelude::*;
use rand::Rng;
use ring::digest::{digest, SHA256};

#[derive(Clone)]
#[napi(object)]
pub struct BrowserFingerprint {
    /// User agent string
    pub user_agent: String,
    /// Platform (Win32, MacIntel, Linux x86_64)
    pub platform: String,
    /// Number of CPU cores
    pub hardware_concurrency: u32,
    /// Device memory in GB
    pub device_memory: u32,
    /// Screen width
    pub screen_width: u32,
    /// Screen height
    pub screen_height: u32,
    /// Color depth
    pub color_depth: u32,
    /// Timezone offset in minutes
    pub timezone_offset: i32,
    /// Language
    pub language: String,
    /// Languages array
    pub languages: Vec<String>,
    /// Canvas noise seed (for consistent spoofing)
    pub canvas_seed: String,
    /// WebGL vendor
    pub webgl_vendor: String,
    /// WebGL renderer
    pub webgl_renderer: String,
    /// Audio context noise seed
    pub audio_seed: String,
}

/// Predefined user agents for rotation
const USER_AGENTS: &[&str] = &[
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:121.0) Gecko/20100101 Firefox/121.0",
];

const PLATFORMS: &[&str] = &["Win32", "MacIntel", "Linux x86_64"];

const WEBGL_VENDORS: &[&str] = &[
    "Google Inc. (NVIDIA)",
    "Google Inc. (AMD)",
    "Google Inc. (Intel)",
    "Intel Inc.",
    "NVIDIA Corporation",
];

const WEBGL_RENDERERS: &[&str] = &[
    "ANGLE (NVIDIA GeForce GTX 1080 Direct3D11 vs_5_0 ps_5_0)",
    "ANGLE (NVIDIA GeForce RTX 3080 Direct3D11 vs_5_0 ps_5_0)",
    "ANGLE (AMD Radeon RX 6800 Direct3D11 vs_5_0 ps_5_0)",
    "ANGLE (Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0)",
    "ANGLE (Apple M1 Pro)",
    "Mesa Intel(R) UHD Graphics 630",
];

const SCREEN_SIZES: &[(u32, u32)] = &[
    (1920, 1080),
    (2560, 1440),
    (1366, 768),
    (1536, 864),
    (1440, 900),
    (3840, 2160),
];

/// Generate a random browser fingerprint
pub fn generate_random_fingerprint() -> BrowserFingerprint {
    let mut rng = rand::thread_rng();
    
    let user_agent = USER_AGENTS[rng.gen_range(0..USER_AGENTS.len())].to_string();
    let platform = get_platform_for_ua(&user_agent);
    
    let (screen_width, screen_height) = SCREEN_SIZES[rng.gen_range(0..SCREEN_SIZES.len())];
    
    // Generate deterministic seeds based on random data
    let canvas_seed = generate_seed(&mut rng);
    let audio_seed = generate_seed(&mut rng);
    
    BrowserFingerprint {
        user_agent,
        platform,
        hardware_concurrency: [4, 8, 12, 16][rng.gen_range(0..4)],
        device_memory: [4, 8, 16, 32][rng.gen_range(0..4)],
        screen_width,
        screen_height,
        color_depth: 24,
        timezone_offset: [-480, -420, -360, -300, -240, 0, 60, 120][rng.gen_range(0..8)],
        language: "en-US".to_string(),
        languages: vec!["en-US".to_string(), "en".to_string()],
        canvas_seed,
        webgl_vendor: WEBGL_VENDORS[rng.gen_range(0..WEBGL_VENDORS.len())].to_string(),
        webgl_renderer: WEBGL_RENDERERS[rng.gen_range(0..WEBGL_RENDERERS.len())].to_string(),
        audio_seed,
    }
}

/// Get platform based on user agent
fn get_platform_for_ua(ua: &str) -> String {
    if ua.contains("Windows") {
        "Win32".to_string()
    } else if ua.contains("Macintosh") {
        "MacIntel".to_string()
    } else {
        "Linux x86_64".to_string()
    }
}

/// Generate a random seed string
fn generate_seed(rng: &mut impl Rng) -> String {
    let random_bytes: [u8; 32] = rng.gen();
    let hash = digest(&SHA256, &random_bytes);
    base64::encode(hash.as_ref())
}

/// Generate JavaScript injection code for fingerprint spoofing
#[napi]
pub fn get_fingerprint_injection_script(fingerprint: BrowserFingerprint) -> String {
    format!(r#"
(function() {{
    if (window.__ghostFingerprintApplied) return;
    window.__ghostFingerprintApplied = true;
    
    // Navigator spoofing
    const navigatorProps = {{
        userAgent: '{}',
        platform: '{}',
        hardwareConcurrency: {},
        deviceMemory: {},
        language: '{}',
        languages: {},
    }};
    
    Object.keys(navigatorProps).forEach(key => {{
        try {{
            Object.defineProperty(navigator, key, {{
                get: () => navigatorProps[key],
                configurable: true
            }});
        }} catch (e) {{}}
    }});
    
    // Screen spoofing
    Object.defineProperty(screen, 'width', {{ get: () => {} }});
    Object.defineProperty(screen, 'height', {{ get: () => {} }});
    Object.defineProperty(screen, 'availWidth', {{ get: () => {} }});
    Object.defineProperty(screen, 'availHeight', {{ get: () => {} }});
    Object.defineProperty(screen, 'colorDepth', {{ get: () => {} }});
    
    // Canvas fingerprint noise
    const canvasSeed = '{}';
    const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function(type) {{
        const ctx = this.getContext('2d');
        if (ctx) {{
            const imageData = ctx.getImageData(0, 0, this.width, this.height);
            for (let i = 0; i < imageData.data.length; i += 4) {{
                // Add subtle noise based on seed
                const noise = (canvasSeed.charCodeAt(i % canvasSeed.length) % 3) - 1;
                imageData.data[i] = Math.max(0, Math.min(255, imageData.data[i] + noise));
            }}
            ctx.putImageData(imageData, 0, 0);
        }}
        return originalToDataURL.apply(this, arguments);
    }};
    
    // WebGL spoofing
    const webglVendor = '{}';
    const webglRenderer = '{}';
    
    const getParameterProto = WebGLRenderingContext.prototype.getParameter;
    WebGLRenderingContext.prototype.getParameter = function(param) {{
        if (param === 37445) return webglVendor;  // UNMASKED_VENDOR_WEBGL
        if (param === 37446) return webglRenderer; // UNMASKED_RENDERER_WEBGL
        return getParameterProto.call(this, param);
    }};
    
    // WebGL2 spoofing
    if (typeof WebGL2RenderingContext !== 'undefined') {{
        const getParameter2Proto = WebGL2RenderingContext.prototype.getParameter;
        WebGL2RenderingContext.prototype.getParameter = function(param) {{
            if (param === 37445) return webglVendor;
            if (param === 37446) return webglRenderer;
            return getParameter2Proto.call(this, param);
        }};
    }}
    
    // Audio fingerprint noise
    const audioSeed = '{}';
    const originalGetChannelData = AudioBuffer.prototype.getChannelData;
    AudioBuffer.prototype.getChannelData = function(channel) {{
        const data = originalGetChannelData.call(this, channel);
        for (let i = 0; i < data.length; i += 100) {{
            const noise = (audioSeed.charCodeAt(i % audioSeed.length) % 10) / 10000000;
            data[i] = data[i] + noise;
        }}
        return data;
    }};
    
    console.log('[Ghost] Fingerprint protection active');
}})();
"#,
        fingerprint.user_agent,
        fingerprint.platform,
        fingerprint.hardware_concurrency,
        fingerprint.device_memory,
        fingerprint.language,
        serde_json::to_string(&fingerprint.languages).unwrap_or_default(),
        fingerprint.screen_width,
        fingerprint.screen_height,
        fingerprint.screen_width,
        fingerprint.screen_height - 40,
        fingerprint.color_depth,
        fingerprint.canvas_seed,
        fingerprint.webgl_vendor,
        fingerprint.webgl_renderer,
        fingerprint.audio_seed,
    )
}

