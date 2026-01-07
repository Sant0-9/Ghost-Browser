/**
 * Timer Accelerator
 * 
 * Speeds up countdown timers and waiting periods:
 * - Accelerates setTimeout/setInterval
 * - Spoofs Date.now() and performance.now()
 * - Skips artificial delays
 */
(function() {
  'use strict';
  
  if (window.__ghostTimerAcceleratorApplied) return;
  window.__ghostTimerAcceleratorApplied = true;

  // Configuration
  const MIN_DELAY = 10;           // Minimum delay for timers (ms)
  const TIME_MULTIPLIER = 100;    // How much faster time appears to pass
  const ENABLED = true;

  if (!ENABLED) return;

  // Store originals
  const originalSetTimeout = window.setTimeout.bind(window);
  const originalSetInterval = window.setInterval.bind(window);
  const originalClearTimeout = window.clearTimeout.bind(window);
  const originalClearInterval = window.clearInterval.bind(window);
  const originalDateNow = Date.now.bind(Date);
  const originalPerfNow = performance.now.bind(performance);

  // Track start time for time spoofing
  const startTime = originalDateNow();
  const perfStartTime = originalPerfNow();
  let fakeTimeElapsed = 0;

  // ============================================
  // Accelerate setTimeout
  // ============================================
  window.setTimeout = function(callback, delay, ...args) {
    // Skip acceleration for very long delays (probably intentional)
    if (delay > 60000) {
      return originalSetTimeout(callback, delay, ...args);
    }
    
    // Accelerate the delay
    const adjustedDelay = Math.max(MIN_DELAY, Math.min(delay || 0, MIN_DELAY));
    
    return originalSetTimeout(callback, adjustedDelay, ...args);
  };

  // ============================================
  // Accelerate setInterval
  // ============================================
  window.setInterval = function(callback, delay, ...args) {
    // Skip acceleration for very frequent intervals (probably animations)
    if (delay < 50) {
      return originalSetInterval(callback, delay, ...args);
    }
    
    // Skip acceleration for very long delays
    if (delay > 60000) {
      return originalSetInterval(callback, delay, ...args);
    }
    
    // Accelerate the delay
    const adjustedDelay = Math.max(MIN_DELAY, Math.min(delay || 0, MIN_DELAY));
    
    return originalSetInterval(callback, adjustedDelay, ...args);
  };

  // ============================================
  // Spoof Date.now()
  // ============================================
  Date.now = function() {
    const realElapsed = originalDateNow() - startTime;
    fakeTimeElapsed = realElapsed * TIME_MULTIPLIER;
    return startTime + fakeTimeElapsed;
  };

  // ============================================
  // Spoof performance.now()
  // ============================================
  Object.defineProperty(performance, 'now', {
    value: function() {
      const realElapsed = originalPerfNow() - perfStartTime;
      return realElapsed * TIME_MULTIPLIER;
    },
    writable: false,
    configurable: true
  });

  // ============================================
  // Update Visual Countdowns
  // ============================================
  function updateCountdowns() {
    const countdownSelectors = [
      '[class*="countdown"]', '[id*="countdown"]',
      '[class*="timer"]', '[id*="timer"]',
      '[class*="wait"]', '[id*="wait"]',
      '[class*="second"]', '[class*="remaining"]',
      '.countdown', '#countdown',
      '.timer', '#timer',
    ];
    
    countdownSelectors.forEach(selector => {
      try {
        document.querySelectorAll(selector).forEach(el => {
          const text = (el.textContent || '').trim();
          
          // Check if it's a number (seconds remaining)
          if (/^\d+$/.test(text)) {
            const current = parseInt(text, 10);
            if (current > 0) {
              el.textContent = '0';
            }
          }
          
          // Check for MM:SS or HH:MM:SS format
          if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(text)) {
            el.textContent = '0:00';
          }
        });
      } catch (e) {}
    });
  }

  // ============================================
  // Enable Disabled Buttons After "Wait"
  // ============================================
  function enableWaitingButtons() {
    const buttonSelectors = [
      'button[disabled]',
      'a.disabled',
      '[class*="disabled"]',
      '[class*="wait"]',
    ];
    
    buttonSelectors.forEach(selector => {
      try {
        document.querySelectorAll(selector).forEach(el => {
          const text = (el.textContent || '').toLowerCase();
          
          // Check if it's a continue/proceed/download type button
          if (text.includes('continue') || 
              text.includes('proceed') || 
              text.includes('download') ||
              text.includes('skip') ||
              text.includes('get') ||
              text.includes('access')) {
            el.disabled = false;
            el.classList.remove('disabled');
            el.style.pointerEvents = 'auto';
            el.style.opacity = '1';
          }
        });
      } catch (e) {}
    });
  }

  // ============================================
  // Skip Video Ads
  // ============================================
  function accelerateVideos() {
    document.querySelectorAll('video').forEach(video => {
      // Check if this might be an ad video
      const isAd = 
        video.closest('[class*="ad"]') ||
        video.classList.toString().toLowerCase().includes('ad') ||
        video.duration < 30; // Short videos are often ads
      
      if (isAd && video.duration > 0) {
        // Skip to near the end
        video.currentTime = Math.max(0, video.duration - 0.1);
        
        // Fire ended event
        video.dispatchEvent(new Event('ended'));
        video.dispatchEvent(new Event('complete'));
      }
    });
  }

  // ============================================
  // Run Periodic Updates
  // ============================================
  originalSetInterval(() => {
    updateCountdowns();
    enableWaitingButtons();
  }, 200);

  // Also run video acceleration periodically
  originalSetInterval(accelerateVideos, 1000);

  // Run once on load
  updateCountdowns();
  enableWaitingButtons();

  console.log('[Ghost] Timer accelerator active');
})();

