/**
 * Cookie Consent Auto-Rejecter
 * 
 * Automatically detects and rejects cookie consent popups.
 * Supports major consent frameworks:
 * - OneTrust
 * - Cookiebot
 * - CookieConsent
 * - Quantcast
 * - TrustArc
 * - Generic patterns
 */
(function() {
  'use strict';
  
  if (window.__ghostConsentRejecterApplied) return;
  window.__ghostConsentRejecterApplied = true;

  // Reject button selectors (prioritized)
  const rejectSelectors = [
    // OneTrust
    '#onetrust-reject-all-handler',
    '.ot-pc-refuse-all-handler',
    '#onetrust-pc-btn-handler + button', // Reject in preferences
    
    // Cookiebot
    '#CybotCookiebotDialogBodyButtonDecline',
    '#CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll',
    
    // CookieConsent (various versions)
    '.cc-deny',
    '.cc-btn.cc-dismiss',
    'button.cc-nb-reject',
    
    // Quantcast
    '.qc-cmp2-summary-buttons button.qc-cmp2-button:last-child',
    'button[mode="secondary"]',
    
    // TrustArc
    '.truste-consent-button[aria-label*="decline"]',
    '.truste-consent-button[aria-label*="reject"]',
    '#truste-consent-required',
    
    // Didomi
    '#didomi-notice-disagree-button',
    'button.didomi-button-highlight',
    
    // Generic patterns - class/id based
    '[class*="cookie"] button[class*="reject"]',
    '[class*="cookie"] button[class*="decline"]',
    '[class*="consent"] button[class*="reject"]',
    '[class*="consent"] button[class*="decline"]',
    '[class*="gdpr"] button[class*="reject"]',
    '[class*="privacy"] button[class*="reject"]',
    'button[class*="reject-all"]',
    'button[class*="deny-all"]',
    'a[class*="reject-all"]',
    'a[class*="deny-all"]',
    
    // Generic patterns - data attributes
    '[data-action="reject"]',
    '[data-action="decline"]',
    '[data-action="deny"]',
    '[data-gdpr-action="reject"]',
    '[data-consent-action="reject"]',
    
    // Aria labels
    'button[aria-label*="Reject"]',
    'button[aria-label*="Decline"]',
    'button[aria-label*="Deny"]',
    'button[aria-label*="refuse"]',
    
    // French
    'button[aria-label*="Refuser"]',
    '[class*="refuser"]',
    
    // German
    'button[aria-label*="Ablehnen"]',
    '[class*="ablehnen"]',
    
    // Spanish
    'button[aria-label*="Rechazar"]',
    
    // Close/dismiss buttons as fallback
    '[class*="cookie"] [class*="close"]',
    '[class*="consent"] [class*="close"]',
  ];

  // Accept button selectors (to avoid accidentally clicking)
  const acceptPatterns = [
    /accept/i,
    /agree/i,
    /allow/i,
    /enable/i,
    /consent/i,
    /akzeptieren/i, // German
    /accepter/i,    // French
    /aceptar/i,     // Spanish
  ];

  // Text content patterns for reject buttons
  const rejectTextPatterns = [
    /^reject(\s+all)?$/i,
    /^decline(\s+all)?$/i,
    /^deny(\s+all)?$/i,
    /^refuse(\s+all)?$/i,
    /^no,?\s*thanks?$/i,
    /^only\s+necessary$/i,
    /^only\s+essential$/i,
    /^necessary\s+only$/i,
    /^essential\s+only$/i,
    /^manage\s+preferences$/i,
    /^refuser$/i,           // French
    /^ablehnen$/i,          // German
    /^rechazar$/i,          // Spanish
    /^rifiuta$/i,           // Italian
    /^weigeren$/i,          // Dutch
  ];

  // Check if element is visible
  function isVisible(el) {
    if (!el) return false;
    const style = getComputedStyle(el);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           el.offsetParent !== null;
  }

  // Check if button text matches reject patterns
  function isRejectButton(el) {
    const text = (el.textContent || el.innerText || '').trim();
    
    // Check if it matches any reject pattern
    if (rejectTextPatterns.some(pattern => pattern.test(text))) {
      // Make sure it's not actually an accept button
      if (!acceptPatterns.some(pattern => pattern.test(text))) {
        return true;
      }
    }
    
    return false;
  }

  // Click reject buttons
  function clickRejectButtons() {
    // First try specific selectors
    for (const selector of rejectSelectors) {
      try {
        const elements = document.querySelectorAll(selector);
        for (const el of elements) {
          if (isVisible(el)) {
            el.click();
            console.log('[Ghost] Clicked reject button:', selector);
            return true;
          }
        }
      } catch (e) {}
    }
    
    // Then try text matching on buttons/links
    const clickableElements = document.querySelectorAll('button, a, [role="button"]');
    
    for (const el of clickableElements) {
      if (isVisible(el) && isRejectButton(el)) {
        el.click();
        console.log('[Ghost] Clicked reject button by text:', el.textContent.trim());
        return true;
      }
    }
    
    return false;
  }

  // Remove consent overlays entirely
  function removeConsentOverlays() {
    const overlaySelectors = [
      '#onetrust-consent-sdk',
      '#CybotCookiebotDialog',
      '.cc-window',
      '.qc-cmp2-container',
      '#truste-consent-track',
      '#didomi-host',
      '[class*="cookie-consent"]',
      '[class*="cookieConsent"]',
      '[class*="cookie-banner"]',
      '[class*="cookie-notice"]',
      '[class*="gdpr-banner"]',
      '[class*="privacy-banner"]',
    ];
    
    overlaySelectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(el => {
        if (el.style.display !== 'none') {
          el.style.display = 'none';
        }
      });
    });
    
    // Restore scrolling
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
    document.body.classList.remove('modal-open', 'no-scroll', 'noscroll');
  }

  // Main consent handler
  function handleConsent() {
    // Try to click reject first
    const clicked = clickRejectButtons();
    
    // If we clicked something, wait a bit then clean up
    if (clicked) {
      setTimeout(removeConsentOverlays, 500);
    } else {
      // If no reject button found, just hide overlays
      removeConsentOverlays();
    }
  }

  // Run immediately
  handleConsent();
  
  // Run again after delays (for late-loading banners)
  setTimeout(handleConsent, 500);
  setTimeout(handleConsent, 1500);
  setTimeout(handleConsent, 3000);
  
  // Watch for dynamically added consent banners
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.addedNodes.length) {
        // Debounce to avoid multiple rapid calls
        clearTimeout(window.__ghostConsentDebounce);
        window.__ghostConsentDebounce = setTimeout(handleConsent, 200);
      }
    }
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  console.log('[Ghost] Consent rejecter active');
})();

