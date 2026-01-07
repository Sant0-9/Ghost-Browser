/**
 * Ad Phantom Engine
 * 
 * Three modes of operation:
 * 1. BLOCK - Intercept ad requests, return empty response
 * 2. PHANTOM - Let ad "load" in hidden iframe, spoof impression callbacks
 * 3. ACCELERATE - For video ads: skip to end, fire completion events
 */
(function() {
  'use strict';
  
  if (window.__ghostAdPhantomApplied) return;
  window.__ghostAdPhantomApplied = true;

  // Configuration
  const config = {
    mode: 'phantom', // 'block', 'phantom', 'accelerate'
    enabled: true,
    debug: false,
  };

  // Ad-related patterns
  const adPatterns = {
    domains: [
      /doubleclick\.net/i,
      /googlesyndication\.com/i,
      /googleadservices\.com/i,
      /google-analytics\.com/i,
      /googletagmanager\.com/i,
      /facebook\.net.*fbevents/i,
      /amazon-adsystem\.com/i,
      /adnxs\.com/i,
      /rubiconproject\.com/i,
      /pubmatic\.com/i,
      /criteo\.com/i,
      /outbrain\.com/i,
      /taboola\.com/i,
      /ads\./i,
      /ad\./i,
      /tracking\./i,
      /analytics\./i,
    ],
    elements: [
      '[class*="ad-"]',
      '[class*="ads-"]',
      '[class*="advert"]',
      '[id*="ad-"]',
      '[id*="ads-"]',
      '[id*="advert"]',
      'ins.adsbygoogle',
      'iframe[src*="doubleclick"]',
      'iframe[src*="googlesyndication"]',
      '[data-ad]',
      '[data-ad-slot]',
    ],
  };

  // Callback names commonly used for ad impressions
  const impressionCallbacks = [
    'onAdImpression',
    'onAdLoaded',
    'onAdComplete',
    'onSlotRenderEnded',
    'onImpressionViewable',
    'googletag',
    '__cmp',
  ];

  // ============================================
  // Mode 1: BLOCK - Remove ad elements
  // ============================================
  function blockAds() {
    const selectors = adPatterns.elements.join(', ');
    
    const removeAds = () => {
      document.querySelectorAll(selectors).forEach(el => {
        el.style.display = 'none';
        el.style.visibility = 'hidden';
        el.style.height = '0';
        el.style.width = '0';
        el.style.overflow = 'hidden';
      });
    };
    
    removeAds();
    
    // Observe for dynamically added ads
    new MutationObserver(removeAds).observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  // ============================================
  // Mode 2: PHANTOM - Spoof ad impressions
  // ============================================
  function phantomAds() {
    // Create a hidden container for phantom ads
    const phantomContainer = document.createElement('div');
    phantomContainer.id = '__ghost_phantom_container';
    phantomContainer.style.cssText = `
      position: fixed !important;
      left: -9999px !important;
      top: -9999px !important;
      width: 1px !important;
      height: 1px !important;
      opacity: 0 !important;
      pointer-events: none !important;
      visibility: hidden !important;
    `;
    
    // Add to DOM when ready
    if (document.body) {
      document.body.appendChild(phantomContainer);
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        document.body.appendChild(phantomContainer);
      });
    }
    
    // Intercept ad-related globals
    const fakeGoogletag = {
      cmd: [],
      pubads: () => ({
        addEventListener: () => {},
        enableSingleRequest: () => {},
        collapseEmptyDivs: () => {},
        setTargeting: () => fakeGoogletag.pubads(),
        refresh: () => {},
        getSlots: () => [],
      }),
      enableServices: () => {},
      defineSlot: () => ({
        addService: () => fakeGoogletag.defineSlot(),
        setTargeting: () => fakeGoogletag.defineSlot(),
      }),
      display: () => {},
    };
    
    // Spoof googletag
    Object.defineProperty(window, 'googletag', {
      get: () => fakeGoogletag,
      set: () => {},
      configurable: true,
    });
    
    // Fire fake impression callbacks
    const fireImpressionCallbacks = () => {
      impressionCallbacks.forEach(name => {
        if (typeof window[name] === 'function') {
          try {
            window[name]({ 
              isEmpty: false, 
              slot: {}, 
              size: [300, 250],
              advertiserId: 0,
            });
          } catch (e) {}
        }
      });
    };
    
    // Fire callbacks periodically
    setInterval(fireImpressionCallbacks, 5000);
  }

  // ============================================
  // Mode 3: ACCELERATE - Skip video ads
  // ============================================
  function accelerateVideoAds() {
    const processVideo = (video) => {
      // Check if it's an ad video
      const isAdVideo = 
        video.classList.contains('ad-video') ||
        video.closest('[class*="ad"]') ||
        video.src?.includes('ad') ||
        video.dataset.adPlaying;
      
      if (isAdVideo || video.duration < 60) { // Short videos are often ads
        // Skip to end
        video.currentTime = video.duration || 30;
        video.playbackRate = 16; // Max speed
        
        // Mute
        video.muted = true;
        video.volume = 0;
        
        // Fire completion events
        const events = ['ended', 'complete', 'finish'];
        events.forEach(eventName => {
          video.dispatchEvent(new Event(eventName));
        });
      }
    };
    
    // Process existing videos
    document.querySelectorAll('video').forEach(processVideo);
    
    // Watch for new videos
    new MutationObserver((mutations) => {
      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.tagName === 'VIDEO') {
            processVideo(node);
          } else if (node.querySelectorAll) {
            node.querySelectorAll('video').forEach(processVideo);
          }
        });
      });
    }).observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
    
    // Intercept ad skip buttons and click them
    const clickSkipButtons = () => {
      const skipSelectors = [
        '.ytp-ad-skip-button',
        '.ytp-ad-skip-button-modern',
        '[class*="skip-ad"]',
        '[class*="skipAd"]',
        '[class*="ad-skip"]',
        'button[aria-label*="Skip"]',
      ];
      
      skipSelectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(btn => {
          btn.click();
        });
      });
    };
    
    setInterval(clickSkipButtons, 500);
  }

  // ============================================
  // Initialize based on mode
  // ============================================
  function initialize() {
    if (!config.enabled) return;
    
    switch (config.mode) {
      case 'block':
        blockAds();
        break;
      case 'phantom':
        blockAds(); // Also hide ads
        phantomAds();
        break;
      case 'accelerate':
        blockAds();
        phantomAds();
        accelerateVideoAds();
        break;
    }
    
    if (config.debug) {
      console.log('[Ghost] Ad Phantom active - Mode:', config.mode);
    }
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }

  console.log('[Ghost] Ad Phantom engine active');
})();

