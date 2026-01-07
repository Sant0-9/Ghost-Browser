/**
 * DevTools Cloaking - Makes DevTools undetectable
 * 
 * Defeats detection methods:
 * 1. Window size difference (outerWidth - innerWidth > 160)
 * 2. Console inspection tricks (getters that fire when inspected)
 * 3. Performance timing (debugger pauses affect timing)
 * 4. Element inspection via toString()
 * 5. Firebug/React DevTools global object detection
 */
(function() {
  'use strict';
  
  if (window.__ghostDevToolsCloakApplied) return;
  window.__ghostDevToolsCloakApplied = true;

  // ============================================
  // Method 1: Window Size Spoofing
  // ============================================
  // Sites detect DevTools via: outerWidth - innerWidth > 160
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

  // ============================================
  // Method 2: Console Detection Prevention
  // ============================================
  // Some sites use console.log with a getter that fires when console is opened
  const originalConsole = window.console;
  const safeConsole = Object.create(null);
  
  const consoleMethods = ['log', 'warn', 'error', 'info', 'debug', 'table', 'trace', 'dir', 'clear', 'count', 'assert', 'group', 'groupCollapsed', 'groupEnd', 'time', 'timeEnd', 'profile', 'profileEnd'];
  
  consoleMethods.forEach(method => {
    if (typeof originalConsole[method] === 'function') {
      safeConsole[method] = originalConsole[method].bind(originalConsole);
      // Prevent toString detection
      Object.defineProperty(safeConsole[method], 'toString', {
        value: () => `function ${method}() { [native code] }`,
        writable: false,
        configurable: false
      });
    }
  });
  
  // Make console appear native
  Object.defineProperty(window, 'console', {
    get: () => safeConsole,
    configurable: true
  });

  // ============================================
  // Method 3: Performance Timing Spoofing
  // ============================================
  // Debugger pauses affect performance.now() timing
  const perfStart = performance.now();
  let fakeOffset = 0;
  
  const originalPerfNow = performance.now.bind(performance);
  
  Object.defineProperty(performance, 'now', {
    value: function() {
      return originalPerfNow() + fakeOffset;
    },
    writable: false,
    configurable: true
  });

  // ============================================
  // Method 4: Function.prototype.toString Protection
  // ============================================
  // Prevents detection of our modifications
  const originalFunctionToString = Function.prototype.toString;
  
  Function.prototype.toString = function() {
    if (this === Function.prototype.toString) {
      return 'function toString() { [native code] }';
    }
    if (this === performance.now) {
      return 'function now() { [native code] }';
    }
    return originalFunctionToString.call(this);
  };

  // ============================================
  // Method 5: Hide DevTools Globals
  // ============================================
  // Hide Firebug, React DevTools, Vue DevTools, etc.
  const hiddenGlobals = ['Firebug', '__REACT_DEVTOOLS_GLOBAL_HOOK__', '__VUE_DEVTOOLS_GLOBAL_HOOK__'];
  
  hiddenGlobals.forEach(name => {
    Object.defineProperty(window, name, {
      get: () => undefined,
      set: () => {},
      configurable: true
    });
  });

  // ============================================
  // Method 6: Block Detection Intervals
  // ============================================
  const originalSetInterval = window.setInterval;
  
  window.setInterval = function(callback, delay, ...args) {
    const callbackStr = typeof callback === 'function' ? callback.toString() : String(callback);
    
    // Block suspicious detection intervals
    const suspiciousPatterns = [
      'devtools',
      'debugger',
      'outerWidth',
      'outerHeight',
      'innerWidth',
      'innerHeight',
      'console',
      'firebug'
    ];
    
    const isSuspicious = suspiciousPatterns.some(pattern => 
      callbackStr.toLowerCase().includes(pattern)
    );
    
    if (isSuspicious) {
      // Return a fake interval ID but don't actually run
      return originalSetInterval(() => {}, 999999999);
    }
    
    return originalSetInterval.call(window, callback, delay, ...args);
  };

  // ============================================
  // Method 7: Image Error Detection Prevention
  // ============================================
  // Some sites use Image elements with special src that error when DevTools is open
  const OriginalImage = window.Image;
  
  window.Image = function(width, height) {
    const img = new OriginalImage(width, height);
    
    // Intercept onerror to prevent DevTools detection
    let realOnError = null;
    Object.defineProperty(img, 'onerror', {
      get: () => realOnError,
      set: (handler) => {
        realOnError = function(e) {
          // Only call handler if it's not a DevTools detection attempt
          if (!img.src.includes('devtools') && !img.src.includes('debug')) {
            handler && handler.call(img, e);
          }
        };
      }
    });
    
    return img;
  };
  window.Image.prototype = OriginalImage.prototype;

  console.log('[Ghost] DevTools cloaking active');
})();

