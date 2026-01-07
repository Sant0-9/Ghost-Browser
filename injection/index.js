/**
 * Ghost Browser - Injection Script
 * 
 * Targets streaming site ads while preserving functionality
 */

(function() {
  'use strict';
  
  if (window.__ghostBrowserInjected) return;
  window.__ghostBrowserInjected = true;
  
  const log = (...args) => console.log('[Ghost]', ...args);

  // ============================================
  // 1. DevTools Cloaking (Safe)
  // ============================================
  try {
    Object.defineProperty(window, 'outerWidth', { 
      get: () => window.innerWidth, 
      configurable: true 
    });
    Object.defineProperty(window, 'outerHeight', { 
      get: () => window.innerHeight, 
      configurable: true 
    });
  } catch(e) {}

  // ============================================
  // 2. Debugger Killer (Safe)
  // ============================================
  try {
    const stripDebugger = code => {
      if (typeof code === 'string') {
        return code.replace(/debugger\s*;?/gi, '');
      }
      return code;
    };
    
    const OriginalFunction = Function;
    window.Function = function(...args) {
      if (args.length > 0) {
        args[args.length - 1] = stripDebugger(args[args.length - 1]);
      }
      return OriginalFunction.apply(this, args);
    };
    window.Function.prototype = OriginalFunction.prototype;
  } catch(e) {}

  // ============================================
  // 3. Block Popup/Redirect Scripts
  // ============================================
  try {
    // Neutralize window.open
    const realOpen = window.open;
    window.open = function(url, ...args) {
      // Allow same-origin or trusted
      if (url && typeof url === 'string') {
        const isSameOrigin = url.startsWith('/') || url.startsWith(location.origin);
        const isTrusted = ['youtube.com', 'google.com', 'github.com'].some(d => url.includes(d));
        if (!isSameOrigin && !isTrusted) {
          log('Blocked popup:', url);
          return null;
        }
      }
      return realOpen.apply(this, [url, ...args]);
    };

    // Block onclick popups
    document.addEventListener('click', (e) => {
      const el = e.target;
      if (el && el.onclick && String(el.onclick).includes('window.open')) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
  } catch(e) {}

  // ============================================
  // 4. Aggressive Ad Element Hiding
  // ============================================
  const hideAds = () => {
    // Very specific selectors for streaming sites
    const adSelectors = [
      // Google Ads
      'ins.adsbygoogle',
      '[id^="google_ads"]',
      '[id^="div-gpt-ad"]',
      
      // Common ad containers
      '[class*="ad-container"]',
      '[class*="ad-wrapper"]',
      '[class*="ad-banner"]',
      '[class*="advertisement"]',
      '[id*="ad-container"]',
      '[id*="ad-wrapper"]',
      
      // Fake download buttons (BIG problem on streaming sites)
      'a[href*="download"][class*="btn"]:not([download])',
      'button[class*="download"]:not([type="submit"])',
      '.download-btn',
      '[class*="fake-download"]',
      '[class*="downloadbtn"]',
      
      // Pop overlays
      '[class*="popup-overlay"]',
      '[class*="overlay-ad"]',
      '[id*="popup-overlay"]',
      
      // Sticky/floating ads
      '[class*="sticky-ad"]',
      '[class*="floating-ad"]',
      '[class*="bottom-banner"]',
      
      // iframes from ad networks
      'iframe[src*="ad"]',
      'iframe[src*="pop"]',
      'iframe[src*="click"]',
      'iframe[src*="banner"]',
      'iframe:not([src*="youtube"]):not([src*="player"]):not([src*="embed"])[style*="z-index"]',
    ];
    
    adSelectors.forEach(selector => {
      try {
        document.querySelectorAll(selector).forEach(el => {
          // Don't hide if it's part of the actual video player
          if (el.closest('.player') || el.closest('[class*="video-player"]') || 
              el.closest('#player') || el.closest('.jw-wrapper')) {
            return;
          }
          el.style.setProperty('display', 'none', 'important');
          el.style.setProperty('visibility', 'hidden', 'important');
          el.style.setProperty('opacity', '0', 'important');
          el.style.setProperty('pointer-events', 'none', 'important');
          el.style.setProperty('height', '0', 'important');
          el.style.setProperty('overflow', 'hidden', 'important');
        });
      } catch(e) {}
    });

    // Remove high z-index overlays that block content
    document.querySelectorAll('div, section').forEach(el => {
      try {
        const style = getComputedStyle(el);
        const zIndex = parseInt(style.zIndex) || 0;
        const position = style.position;
        
        // High z-index fixed/absolute elements are usually ads
        if (zIndex > 9000 && (position === 'fixed' || position === 'absolute')) {
          // Check if it's blocking interaction
          const rect = el.getBoundingClientRect();
          const isFullscreen = rect.width > window.innerWidth * 0.8 && 
                              rect.height > window.innerHeight * 0.8;
          
          // Check content for ad keywords
          const text = (el.textContent || '').toLowerCase();
          const isAd = text.includes('download') || text.includes('click here') ||
                      text.includes('winner') || text.includes('congratulations') ||
                      text.includes('virus') || text.includes('update') ||
                      text.includes('adblock');
          
          if (isFullscreen || isAd) {
            el.style.setProperty('display', 'none', 'important');
            log('Removed overlay:', el.className || el.id);
          }
        }
      } catch(e) {}
    });

    // Restore scroll
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
  };

  // Run on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hideAds);
  } else {
    hideAds();
  }
  
  // Run periodically for dynamic content (but not too often)
  setTimeout(hideAds, 1000);
  setTimeout(hideAds, 3000);
  setTimeout(hideAds, 5000);
  setTimeout(hideAds, 10000);

  // ============================================
  // 5. Cookie Consent Auto-Reject
  // ============================================
  const rejectCookies = () => {
    const rejectSelectors = [
      '#onetrust-reject-all-handler',
      '#CybotCookiebotDialogBodyButtonDecline',
      '.cc-deny', '.cc-dismiss',
      'button[data-testid="GDPR-reject"]',
      '[data-action="reject"]',
      '.fc-cta-do-not-consent',
      'button[title="Reject"]',
      'button[aria-label="Reject"]',
    ];
    
    rejectSelectors.forEach(sel => {
      try {
        const btn = document.querySelector(sel);
        if (btn && btn.offsetParent !== null) {
          btn.click();
          log('Rejected cookies');
        }
      } catch(e) {}
    });
  };

  setTimeout(rejectCookies, 1500);
  setTimeout(rejectCookies, 4000);

  // ============================================
  // 6. Neutralize Ad Scripts
  // ============================================
  try {
    // Block common ad globals
    const adGlobals = [
      'googletag', 'pbjs', 'apstag', '_taboola', 'outbrain',
      'MRAID', 'mraid', 'admob', 'adsbygoogle'
    ];
    
    adGlobals.forEach(name => {
      try {
        Object.defineProperty(window, name, {
          get: () => ({
            cmd: [],
            push: () => {},
            que: [],
            pubads: () => ({ 
              addEventListener: () => {}, 
              enableSingleRequest: () => {},
              refresh: () => [],
              getSlots: () => [],
            }),
            enableServices: () => {},
            defineSlot: () => ({ addService: () => ({}) }),
            display: () => {},
          }),
          set: () => {},
          configurable: true,
        });
      } catch(e) {}
    });
  } catch(e) {}

  // ============================================
  // 7. Block Malicious Redirects
  // ============================================
  try {
    // Intercept location changes
    let realLocation = window.location;
    
    const checkRedirect = (url) => {
      if (typeof url !== 'string') return true;
      
      const badPatterns = [
        'adf.ly', 'sh.st', 'bc.vc', 'ouo.io', 'linkbucks',
        'shorte.st', 'adfoc.us', 'clk.ink', 'tinyurl5',
        'download-', 'click-', 'redirect-'
      ];
      
      return !badPatterns.some(p => url.toLowerCase().includes(p));
    };

    // Can't fully override location, but can intercept some attempts
    const originalAssign = location.assign;
    const originalReplace = location.replace;
    
    location.assign = function(url) {
      if (checkRedirect(url)) {
        originalAssign.call(this, url);
      } else {
        log('Blocked redirect:', url);
      }
    };
    
    location.replace = function(url) {
      if (checkRedirect(url)) {
        originalReplace.call(this, url);
      } else {
        log('Blocked redirect:', url);
      }
    };
  } catch(e) {}

  log('Ghost Browser protection active');
  window.__ghostConfig = { active: true };
})();
