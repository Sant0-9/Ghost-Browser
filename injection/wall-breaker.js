/**
 * Wall Breaker
 * 
 * Removes blocking overlays and restores page functionality:
 * - Adblock detection overlays
 * - Paywall overlays
 * - Scroll locks
 * - Content blockers
 * - Anti-copy protections
 */
(function() {
  'use strict';
  
  if (window.__ghostWallBreakerApplied) return;
  window.__ghostWallBreakerApplied = true;

  // Keywords that indicate blocking content
  const BLOCK_KEYWORDS = [
    'adblock', 'ad-block', 'ad block',
    'adblocker', 'ad-blocker', 'ad blocker',
    'detected', 'detection',
    'disable', 'disabled',
    'whitelist', 'white-list',
    'please wait', 'waiting',
    'anti-adblock', 'anti adblock',
    'ublock', 'u-block',
    'blocker detected',
    'turn off',
    'deactivate',
    'subscribe', 'subscription',
    'premium', 'upgrade',
    'unlock', 'locked',
    'paywall', 'pay wall',
    'members only', 'member only',
    'sign up to continue',
    'create account',
    'free trial',
  ];

  // High z-index threshold for overlays
  const Z_INDEX_THRESHOLD = 900;

  // ============================================
  // Remove Blocking Overlays
  // ============================================
  function removeBlockingElements() {
    document.querySelectorAll('*').forEach(el => {
      try {
        const style = getComputedStyle(el);
        const zIndex = parseInt(style.zIndex) || 0;
        const text = (el.textContent || '').toLowerCase();
        const className = (el.className || '').toLowerCase();
        const id = (el.id || '').toLowerCase();
        
        // Check for blocking indicators
        const isBlockingText = BLOCK_KEYWORDS.some(kw => text.includes(kw));
        const isBlockingClass = BLOCK_KEYWORDS.some(kw => className.includes(kw.replace(/\s+/g, '')));
        const isBlockingId = BLOCK_KEYWORDS.some(kw => id.includes(kw.replace(/\s+/g, '')));
        
        // High z-index overlay with blocking content
        if (zIndex > Z_INDEX_THRESHOLD && (isBlockingText || isBlockingClass || isBlockingId)) {
          el.remove();
          return;
        }
        
        // Fixed/absolute positioned full-screen overlays
        if ((style.position === 'fixed' || style.position === 'absolute')) {
          const rect = el.getBoundingClientRect();
          const isFullScreen = rect.width >= window.innerWidth * 0.8 && rect.height >= window.innerHeight * 0.8;
          
          if (isFullScreen && zIndex > Z_INDEX_THRESHOLD) {
            if (isBlockingText || isBlockingClass || isBlockingId || style.backgroundColor.includes('rgba')) {
              el.remove();
              return;
            }
          }
        }
        
        // Modal dialogs with blocking content
        if (style.position === 'fixed' && (isBlockingClass || isBlockingId)) {
          el.style.display = 'none';
        }
      } catch (e) {}
    });
  }

  // ============================================
  // Restore Scrolling
  // ============================================
  function restoreScrolling() {
    const scrollBlockers = ['overflow', 'overflowX', 'overflowY'];
    const blockedClasses = [
      'modal-open', 'no-scroll', 'noscroll', 'overflow-hidden',
      'scroll-locked', 'body-locked', 'locked', 'freeze'
    ];
    
    // Restore body scrolling
    scrollBlockers.forEach(prop => {
      document.body.style[prop] = '';
      document.documentElement.style[prop] = '';
    });
    
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    document.body.style.height = '';
    document.body.style.pointerEvents = '';
    document.body.style.userSelect = '';
    
    document.documentElement.style.position = '';
    document.documentElement.style.pointerEvents = '';
    
    // Remove blocking classes
    blockedClasses.forEach(cls => {
      document.body.classList.remove(cls);
      document.documentElement.classList.remove(cls);
    });
  }

  // ============================================
  // Restore Selection and Copy
  // ============================================
  function restoreSelection() {
    // Remove user-select restrictions
    const style = document.createElement('style');
    style.textContent = `
      *, *::before, *::after {
        user-select: auto !important;
        -webkit-user-select: auto !important;
        -moz-user-select: auto !important;
        -ms-user-select: auto !important;
      }
    `;
    document.head.appendChild(style);
    
    // Re-enable context menu
    document.oncontextmenu = null;
    document.body.oncontextmenu = null;
    
    // Re-enable copy
    document.oncopy = null;
    document.body.oncopy = null;
    
    // Re-enable selection
    document.onselectstart = null;
    document.body.onselectstart = null;
    
    // Remove event listeners that block these
    const blockingEvents = ['contextmenu', 'copy', 'cut', 'paste', 'selectstart', 'dragstart'];
    
    blockingEvents.forEach(eventName => {
      document.addEventListener(eventName, (e) => {
        e.stopPropagation();
      }, true);
    });
  }

  // ============================================
  // Remove Blur Effects on Content
  // ============================================
  function removeBlur() {
    document.querySelectorAll('*').forEach(el => {
      const style = getComputedStyle(el);
      if (style.filter.includes('blur') || style.webkitFilter?.includes('blur')) {
        el.style.filter = 'none';
        el.style.webkitFilter = 'none';
      }
    });
    
    // Also inject CSS to prevent future blur
    const style = document.createElement('style');
    style.textContent = `
      [class*="blur"], [class*="locked"], [class*="paywall"] {
        filter: none !important;
        -webkit-filter: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  // ============================================
  // Remove Timer/Countdown Restrictions
  // ============================================
  function bypassTimers() {
    // Find countdown elements and set to 0
    const countdownSelectors = [
      '[class*="countdown"]', '[id*="countdown"]',
      '[class*="timer"]', '[id*="timer"]',
      '[class*="wait"]', '[id*="wait"]',
      '[class*="second"]',
    ];
    
    countdownSelectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(el => {
        const text = el.textContent || '';
        if (/^\d+$/.test(text.trim())) {
          el.textContent = '0';
        }
      });
    });
    
    // Find and click "continue" buttons that appear after timers
    const continueSelectors = [
      'button:not([disabled])',
      'a[class*="continue"]',
      '[class*="skip"]',
      '[class*="proceed"]',
    ];
    
    continueSelectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(el => {
        const text = (el.textContent || '').toLowerCase();
        if (text.includes('continue') || text.includes('skip') || text.includes('proceed')) {
          // Check if it's visible
          const style = getComputedStyle(el);
          if (style.display !== 'none' && style.visibility !== 'hidden') {
            // Don't auto-click, just enable
            el.disabled = false;
            el.style.pointerEvents = 'auto';
          }
        }
      });
    });
  }

  // ============================================
  // Main Cleanup Function
  // ============================================
  function cleanup() {
    removeBlockingElements();
    restoreScrolling();
    removeBlur();
    bypassTimers();
  }

  // Run on load and after delays
  cleanup();
  setTimeout(cleanup, 500);
  setTimeout(cleanup, 1500);
  setTimeout(cleanup, 3000);
  
  // Also run periodically
  setInterval(cleanup, 2000);
  
  // Watch for new blocking elements
  new MutationObserver(cleanup).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  
  // Restore selection once
  restoreSelection();

  console.log('[Ghost] Wall breaker active');
})();

