/**
 * Browser Fingerprint Spoofing
 * 
 * Randomizes all fingerprintable surfaces:
 * - Canvas fingerprint
 * - WebGL fingerprint
 * - Audio fingerprint
 * - Font enumeration
 * - Navigator properties
 * - Screen/window dimensions
 * - Timezone
 * - Language settings
 * - Plugin list
 */
(function() {
  'use strict';
  
  if (window.__ghostFingerprintSpoofApplied) return;
  window.__ghostFingerprintSpoofApplied = true;

  // Generate a consistent seed for this session
  const sessionSeed = Math.random().toString(36).substring(2, 15);
  
  // Simple hash function for deterministic randomness
  function hash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }
  
  // Seeded random number generator
  function seededRandom(seed) {
    const x = Math.sin(hash(sessionSeed + seed)) * 10000;
    return x - Math.floor(x);
  }

  // ============================================
  // Navigator Spoofing
  // ============================================
  const navigatorProps = {
    // Randomize hardware concurrency (CPU cores)
    hardwareConcurrency: [2, 4, 8, 12, 16][Math.floor(seededRandom('cores') * 5)],
    
    // Randomize device memory
    deviceMemory: [2, 4, 8, 16][Math.floor(seededRandom('memory') * 4)],
    
    // Consistent language
    language: 'en-US',
    languages: ['en-US', 'en'],
    
    // Platform (consistent with user agent)
    platform: navigator.userAgent.includes('Windows') ? 'Win32' : 
              navigator.userAgent.includes('Mac') ? 'MacIntel' : 'Linux x86_64',
    
    // Disable plugins enumeration
    plugins: { length: 0 },
    mimeTypes: { length: 0 },
    
    // Disable battery API
    getBattery: undefined,
  };
  
  Object.keys(navigatorProps).forEach(key => {
    try {
      Object.defineProperty(navigator, key, {
        get: () => navigatorProps[key],
        configurable: true
      });
    } catch (e) {}
  });

  // ============================================
  // Screen Spoofing
  // ============================================
  const screenSizes = [
    { width: 1920, height: 1080 },
    { width: 2560, height: 1440 },
    { width: 1366, height: 768 },
    { width: 1536, height: 864 },
  ];
  
  const selectedScreen = screenSizes[Math.floor(seededRandom('screen') * screenSizes.length)];
  
  const screenProps = {
    width: selectedScreen.width,
    height: selectedScreen.height,
    availWidth: selectedScreen.width,
    availHeight: selectedScreen.height - 40,
    colorDepth: 24,
    pixelDepth: 24,
  };
  
  Object.keys(screenProps).forEach(key => {
    try {
      Object.defineProperty(screen, key, {
        get: () => screenProps[key],
        configurable: true
      });
    } catch (e) {}
  });

  // ============================================
  // Canvas Fingerprint Noise
  // ============================================
  const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
  const originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;
  
  // Add subtle noise to canvas
  function addCanvasNoise(imageData) {
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      // Add noise based on session seed
      const noise = (hash(sessionSeed + i.toString()) % 3) - 1;
      data[i] = Math.max(0, Math.min(255, data[i] + noise));     // R
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise)); // G
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise)); // B
    }
    return imageData;
  }
  
  HTMLCanvasElement.prototype.toDataURL = function(type, quality) {
    const ctx = this.getContext('2d');
    if (ctx) {
      try {
        const imageData = ctx.getImageData(0, 0, this.width, this.height);
        addCanvasNoise(imageData);
        ctx.putImageData(imageData, 0, 0);
      } catch (e) {}
    }
    return originalToDataURL.call(this, type, quality);
  };
  
  CanvasRenderingContext2D.prototype.getImageData = function(sx, sy, sw, sh) {
    const imageData = originalGetImageData.call(this, sx, sy, sw, sh);
    return addCanvasNoise(imageData);
  };

  // ============================================
  // WebGL Fingerprint Spoofing
  // ============================================
  const webglVendors = [
    'Google Inc. (NVIDIA)',
    'Google Inc. (AMD)',
    'Google Inc. (Intel)',
  ];
  
  const webglRenderers = [
    'ANGLE (NVIDIA GeForce GTX 1080 Direct3D11 vs_5_0 ps_5_0)',
    'ANGLE (NVIDIA GeForce RTX 3080 Direct3D11 vs_5_0 ps_5_0)',
    'ANGLE (AMD Radeon RX 6800 Direct3D11 vs_5_0 ps_5_0)',
    'ANGLE (Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0)',
  ];
  
  const selectedVendor = webglVendors[Math.floor(seededRandom('webgl_vendor') * webglVendors.length)];
  const selectedRenderer = webglRenderers[Math.floor(seededRandom('webgl_renderer') * webglRenderers.length)];
  
  const originalGetParameter = WebGLRenderingContext.prototype.getParameter;
  
  WebGLRenderingContext.prototype.getParameter = function(param) {
    // UNMASKED_VENDOR_WEBGL
    if (param === 37445) return selectedVendor;
    // UNMASKED_RENDERER_WEBGL
    if (param === 37446) return selectedRenderer;
    return originalGetParameter.call(this, param);
  };
  
  // WebGL2
  if (typeof WebGL2RenderingContext !== 'undefined') {
    const originalGetParameter2 = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function(param) {
      if (param === 37445) return selectedVendor;
      if (param === 37446) return selectedRenderer;
      return originalGetParameter2.call(this, param);
    };
  }

  // ============================================
  // Audio Fingerprint Noise
  // ============================================
  if (typeof AudioBuffer !== 'undefined') {
    const originalGetChannelData = AudioBuffer.prototype.getChannelData;
    
    AudioBuffer.prototype.getChannelData = function(channel) {
      const data = originalGetChannelData.call(this, channel);
      
      // Add subtle noise
      for (let i = 0; i < data.length; i += 100) {
        const noise = (hash(sessionSeed + i.toString()) % 100) / 100000000;
        data[i] = data[i] + noise;
      }
      
      return data;
    };
  }

  // ============================================
  // Timezone Spoofing
  // ============================================
  const timezones = [-480, -420, -360, -300, -240, 0, 60, 120];
  const selectedTimezone = timezones[Math.floor(seededRandom('timezone') * timezones.length)];
  
  Date.prototype.getTimezoneOffset = function() {
    return selectedTimezone;
  };

  // ============================================
  // Font Enumeration Protection
  // ============================================
  // Limit font detection by returning consistent font measurements
  const originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
  const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  
  // Add small random variation to font measurements
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    get: function() {
      const width = originalOffsetWidth.get.call(this);
      if (this.style.fontFamily && this.textContent) {
        return width + (hash(sessionSeed + 'font') % 2);
      }
      return width;
    }
  });

  // ============================================
  // Client Rects Noise
  // ============================================
  const originalGetClientRects = Element.prototype.getClientRects;
  const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect;
  
  Element.prototype.getClientRects = function() {
    const rects = originalGetClientRects.call(this);
    const noise = (hash(sessionSeed + 'rect') % 10) / 100;
    
    // Add noise to DOMRect objects
    return Array.from(rects).map(rect => ({
      ...rect,
      x: rect.x + noise,
      y: rect.y + noise,
      width: rect.width + noise,
      height: rect.height + noise,
    }));
  };
  
  Element.prototype.getBoundingClientRect = function() {
    const rect = originalGetBoundingClientRect.call(this);
    const noise = (hash(sessionSeed + 'boundrect') % 10) / 100;
    
    return {
      x: rect.x + noise,
      y: rect.y + noise,
      width: rect.width + noise,
      height: rect.height + noise,
      top: rect.top + noise,
      right: rect.right + noise,
      bottom: rect.bottom + noise,
      left: rect.left + noise,
      toJSON: rect.toJSON,
    };
  };

  console.log('[Ghost] Fingerprint spoofing active');
})();

