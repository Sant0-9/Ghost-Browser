//! Protection Scripts Module
//!
//! Generates JavaScript injection scripts for various protections.

use napi::bindgen_prelude::*;

/// Get DevTools cloaking script
#[napi]
pub fn get_devtools_cloak_script() -> String {
    r#"
(function() {
    if (window.__ghostDevToolsCloakApplied) return;
    window.__ghostDevToolsCloakApplied = true;
    
    // Method 1: Window size spoofing
    // Sites detect DevTools via outerWidth - innerWidth > 160
    const realOuterWidth = window.outerWidth;
    const realOuterHeight = window.outerHeight;
    
    Object.defineProperty(window, 'outerWidth', {
        get: () => window.innerWidth,
        configurable: true
    });
    Object.defineProperty(window, 'outerHeight', {
        get: () => window.innerHeight,
        configurable: true
    });
    
    // Method 2: Console detection prevention
    // Some sites use console.log with a getter to detect inspection
    const originalConsole = window.console;
    const safeConsole = {};
    
    ['log', 'warn', 'error', 'info', 'debug', 'table', 'trace', 'dir', 'clear'].forEach(method => {
        safeConsole[method] = originalConsole[method]?.bind(originalConsole) || (() => {});
    });
    
    // Prevent toString detection
    Object.keys(safeConsole).forEach(key => {
        if (typeof safeConsole[key] === 'function') {
            safeConsole[key].toString = () => `function ${key}() { [native code] }`;
        }
    });
    
    // Method 3: debugger statement neutralization
    // Override Function constructor to strip debugger statements
    const OriginalFunction = Function;
    window.Function = function(...args) {
        if (args.length > 0) {
            args[args.length - 1] = args[args.length - 1].replace(/debugger\s*;?/gi, '');
        }
        return OriginalFunction.apply(this, args);
    };
    window.Function.prototype = OriginalFunction.prototype;
    window.Function.prototype.constructor = window.Function;
    
    // Method 4: Override eval to strip debugger
    const originalEval = window.eval;
    window.eval = function(code) {
        if (typeof code === 'string') {
            code = code.replace(/debugger\s*;?/gi, '');
        }
        return originalEval.call(window, code);
    };
    
    // Method 5: Performance timing spoofing
    // Debugger pauses affect performance.now() timing
    const perfStart = performance.now();
    let fakeOffset = 0;
    
    const originalPerfNow = performance.now.bind(performance);
    performance.now = function() {
        return originalPerfNow() + fakeOffset;
    };
    
    // Method 6: Hide Firebug/React DevTools
    Object.defineProperty(window, 'Firebug', {
        get: () => undefined,
        set: () => {},
        configurable: true
    });
    
    // Method 7: Prevent element ID inspection trick
    // Some sites create elements and check if their id getter was called
    const originalGetAttribute = Element.prototype.getAttribute;
    Element.prototype.getAttribute = function(name) {
        if (this.__ghostProtected) return null;
        return originalGetAttribute.call(this, name);
    };
    
    // Method 8: Block setInterval-based detection
    const originalSetInterval = window.setInterval;
    window.setInterval = function(callback, delay, ...args) {
        const callbackStr = callback.toString();
        // Block suspicious detection intervals
        if (callbackStr.includes('devtools') || 
            callbackStr.includes('debugger') ||
            callbackStr.includes('outerWidth')) {
            return originalSetInterval(() => {}, 999999);
        }
        return originalSetInterval.call(window, callback, delay, ...args);
    };
    
    console.log('[Ghost] DevTools cloaking active');
})();
"#.to_string()
}

/// Get debugger trap killer script
#[napi]
pub fn get_debugger_killer_script() -> String {
    r#"
(function() {
    if (window.__ghostDebuggerKillerApplied) return;
    window.__ghostDebuggerKillerApplied = true;
    
    // Override Function to remove debugger statements
    const OriginalFunction = Function;
    const functionHandler = {
        construct(target, args) {
            if (args.length > 0 && typeof args[args.length - 1] === 'string') {
                args[args.length - 1] = args[args.length - 1]
                    .replace(/debugger\s*;?/gi, '/* debugger removed */')
                    .replace(/\bdebugger\b/gi, '/* debugger removed */');
            }
            return new target(...args);
        },
        apply(target, thisArg, args) {
            if (args.length > 0 && typeof args[args.length - 1] === 'string') {
                args[args.length - 1] = args[args.length - 1]
                    .replace(/debugger\s*;?/gi, '/* debugger removed */')
                    .replace(/\bdebugger\b/gi, '/* debugger removed */');
            }
            return target.apply(thisArg, args);
        }
    };
    
    window.Function = new Proxy(OriginalFunction, functionHandler);
    window.Function.prototype = OriginalFunction.prototype;
    
    // Override eval
    const originalEval = window.eval;
    window.eval = function(code) {
        if (typeof code === 'string') {
            code = code
                .replace(/debugger\s*;?/gi, '/* debugger removed */')
                .replace(/\bdebugger\b/gi, '/* debugger removed */');
        }
        return originalEval.call(window, code);
    };
    
    // Override setTimeout/setInterval to catch delayed debugger traps
    const wrapTimer = (original) => function(callback, delay, ...args) {
        if (typeof callback === 'string') {
            callback = callback
                .replace(/debugger\s*;?/gi, '')
                .replace(/\bdebugger\b/gi, '');
        }
        return original.call(window, callback, delay, ...args);
    };
    
    window.setTimeout = wrapTimer(window.setTimeout);
    window.setInterval = wrapTimer(window.setInterval);
    
    console.log('[Ghost] Debugger killer active');
})();
"#.to_string()
}

/// Get timer acceleration script
#[napi]
pub fn get_timer_accelerator_script() -> String {
    r#"
(function() {
    if (window.__ghostTimerAcceleratorApplied) return;
    window.__ghostTimerAcceleratorApplied = true;
    
    const MIN_DELAY = 10;
    const TIME_MULTIPLIER = 100;
    
    const originalSetTimeout = window.setTimeout.bind(window);
    const originalSetInterval = window.setInterval.bind(window);
    const originalDateNow = Date.now.bind(Date);
    const originalPerfNow = performance.now.bind(performance);
    
    const startTime = originalDateNow();
    let fakeElapsed = 0;
    
    // Accelerate setTimeout
    window.setTimeout = function(callback, delay, ...args) {
        const adjustedDelay = Math.min(delay || 0, MIN_DELAY);
        return originalSetTimeout(callback, adjustedDelay, ...args);
    };
    
    // Accelerate setInterval
    window.setInterval = function(callback, delay, ...args) {
        const adjustedDelay = Math.min(delay || 0, MIN_DELAY);
        return originalSetInterval(callback, adjustedDelay, ...args);
    };
    
    // Spoof Date.now to report faster time
    Date.now = function() {
        const realElapsed = originalDateNow() - startTime;
        fakeElapsed = realElapsed * TIME_MULTIPLIER;
        return startTime + fakeElapsed;
    };
    
    // Spoof performance.now
    const perfStartTime = originalPerfNow();
    performance.now = function() {
        const realElapsed = originalPerfNow() - perfStartTime;
        return realElapsed * TIME_MULTIPLIER;
    };
    
    // Update countdown displays
    const updateCountdowns = () => {
        const selectors = [
            '[class*="countdown"]', '[id*="countdown"]',
            '[class*="timer"]', '[id*="timer"]',
            '[class*="wait"]', '[id*="wait"]',
            '[class*="second"]'
        ];
        
        selectors.forEach(selector => {
            document.querySelectorAll(selector).forEach(el => {
                const text = el.textContent || '';
                if (/^\d+$/.test(text.trim())) {
                    el.textContent = '0';
                }
            });
        });
    };
    
    originalSetInterval(updateCountdowns, 100);
    
    console.log('[Ghost] Timer accelerator active');
})();
"#.to_string()
}

/// Get wall breaker script (removes overlays)
#[napi]
pub fn get_wall_breaker_script() -> String {
    r#"
(function() {
    if (window.__ghostWallBreakerApplied) return;
    window.__ghostWallBreakerApplied = true;
    
    const BLOCK_KEYWORDS = [
        'adblock', 'ad-block', 'detected', 'disable', 'blocked',
        'please wait', 'anti-adblock', 'whitelist', 'ublock'
    ];
    
    const removeBlockingElements = () => {
        // Remove high z-index overlays with blocking text
        document.querySelectorAll('*').forEach(el => {
            const style = getComputedStyle(el);
            const zIndex = parseInt(style.zIndex) || 0;
            const text = (el.textContent || '').toLowerCase();
            
            if (zIndex > 900) {
                const hasBlockingText = BLOCK_KEYWORDS.some(kw => text.includes(kw));
                if (hasBlockingText) {
                    el.remove();
                    return;
                }
            }
            
            // Remove fixed/absolute overlays
            if ((style.position === 'fixed' || style.position === 'absolute') && zIndex > 9000) {
                el.remove();
            }
        });
    };
    
    const restoreScrolling = () => {
        document.body.style.overflow = 'visible';
        document.body.style.overflowX = 'visible';
        document.body.style.overflowY = 'visible';
        document.body.style.pointerEvents = 'auto';
        document.body.style.userSelect = 'auto';
        
        document.documentElement.style.overflow = 'visible';
        document.documentElement.style.pointerEvents = 'auto';
        
        // Remove common blocking classes
        ['modal-open', 'no-scroll', 'noscroll', 'overflow-hidden'].forEach(cls => {
            document.body.classList.remove(cls);
            document.documentElement.classList.remove(cls);
        });
    };
    
    const cleanup = () => {
        removeBlockingElements();
        restoreScrolling();
    };
    
    // Run immediately
    cleanup();
    
    // Watch for new blocking elements
    new MutationObserver(cleanup).observe(document.documentElement, {
        childList: true,
        subtree: true
    });
    
    // Periodic cleanup
    setInterval(cleanup, 500);
    
    console.log('[Ghost] Wall breaker active');
})();
"#.to_string()
}

/// Get WebRTC blocker script
#[napi]
pub fn get_webrtc_blocker_script() -> String {
    r#"
(function() {
    if (window.__ghostWebRTCBlockerApplied) return;
    window.__ghostWebRTCBlockerApplied = true;
    
    // Disable WebRTC to prevent IP leaks
    Object.defineProperty(navigator, 'mediaDevices', {
        get: () => undefined,
        configurable: true
    });
    
    window.RTCPeerConnection = undefined;
    window.webkitRTCPeerConnection = undefined;
    window.mozRTCPeerConnection = undefined;
    window.RTCDataChannel = undefined;
    window.RTCSessionDescription = undefined;
    window.RTCIceCandidate = undefined;
    
    // Also block via MediaStream
    if (navigator.mediaDevices) {
        navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('Permission denied'));
        navigator.mediaDevices.enumerateDevices = () => Promise.resolve([]);
    }
    
    console.log('[Ghost] WebRTC blocker active');
})();
"#.to_string()
}

/// Get cookie consent auto-reject script
#[napi]
pub fn get_consent_rejecter_script() -> String {
    r#"
(function() {
    if (window.__ghostConsentRejecterApplied) return;
    window.__ghostConsentRejecterApplied = true;
    
    // Selectors for reject/decline buttons
    const rejectSelectors = [
        // Generic patterns
        'button[class*="reject"]', 'button[class*="decline"]', 'button[class*="deny"]',
        'a[class*="reject"]', 'a[class*="decline"]', 'a[class*="deny"]',
        '[data-action="reject"]', '[data-action="decline"]',
        
        // OneTrust
        '#onetrust-reject-all-handler',
        '.ot-pc-refuse-all-handler',
        
        // Cookiebot
        '#CybotCookiebotDialogBodyButtonDecline',
        
        // CookieConsent
        '.cc-deny', '.cc-dismiss',
        
        // Quantcast
        '.qc-cmp2-summary-buttons button:last-child',
        
        // Generic text matching
        'button:contains("Reject")', 'button:contains("Decline")',
        'button:contains("No thanks")', 'button:contains("Refuse")',
    ];
    
    const clickReject = () => {
        for (const selector of rejectSelectors) {
            try {
                const elements = document.querySelectorAll(selector);
                elements.forEach(el => {
                    if (el.offsetParent !== null) { // Is visible
                        el.click();
                    }
                });
            } catch (e) {}
        }
        
        // Also try to find buttons by text content
        document.querySelectorAll('button, a').forEach(el => {
            const text = (el.textContent || '').toLowerCase().trim();
            if (text === 'reject all' || text === 'decline all' || 
                text === 'refuse' || text === 'reject' || text === 'decline') {
                el.click();
            }
        });
    };
    
    // Run on load and periodically for dynamic popups
    clickReject();
    setTimeout(clickReject, 1000);
    setTimeout(clickReject, 3000);
    
    // Watch for cookie dialogs
    new MutationObserver(() => {
        setTimeout(clickReject, 100);
    }).observe(document.body || document.documentElement, {
        childList: true,
        subtree: true
    });
    
    console.log('[Ghost] Consent rejecter active');
})();
"#.to_string()
}

/// Get all protection scripts combined
#[napi]
pub fn get_all_protection_scripts() -> String {
    format!(
        "{}\n{}\n{}\n{}\n{}\n{}",
        get_devtools_cloak_script(),
        get_debugger_killer_script(),
        get_timer_accelerator_script(),
        get_wall_breaker_script(),
        get_webrtc_blocker_script(),
        get_consent_rejecter_script(),
    )
}

