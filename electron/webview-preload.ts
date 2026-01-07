/**
 * Ghost Browser - Webview Preload Script
 * 
 * This script runs BEFORE any page content loads, allowing us to:
 * - Intercept and modify globals before page scripts access them
 * - Block debugger traps before they execute
 * - Setup protection mechanisms early
 */

// Prevent double injection
if (!(window as any).__ghostPreloadApplied) {
  (window as any).__ghostPreloadApplied = true;

  const GHOST_VERSION = '0.1.0';

  // ============================================
  // 1. DevTools Cloaking (EARLY - before any detection)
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
    
    // Hide DevTools globals
    ['Firebug', '__REACT_DEVTOOLS_GLOBAL_HOOK__', '__VUE_DEVTOOLS_GLOBAL_HOOK__'].forEach(name => {
      Object.defineProperty(window, name, { 
        get: () => undefined, 
        set: () => {}, 
        configurable: true 
      });
    });
  } catch (e) {}

  // ============================================
  // 2. Debugger Killer (CRITICAL - must be early)
  // ============================================
  try {
    const stripDebugger = (code: string) => 
      typeof code === 'string' ? code.replace(/debugger\s*;?/gi, '') : code;
    
    const OriginalFunction = Function;
    (window as any).Function = function(...args: any[]) {
      if (args.length > 0) {
        args[args.length - 1] = stripDebugger(args[args.length - 1]);
      }
      return OriginalFunction.apply(this, args as [string]);
    };
    (window as any).Function.prototype = OriginalFunction.prototype;
    
    const originalEval = window.eval;
    (window as any).eval = (code: string) => originalEval.call(window, stripDebugger(code));
  } catch (e) {}

  // ============================================
  // 3. WebRTC Blocker (Privacy)
  // ============================================
  try {
    (window as any).RTCPeerConnection = undefined;
    (window as any).webkitRTCPeerConnection = undefined;
    (window as any).mozRTCPeerConnection = undefined;
  } catch (e) {}

  // ============================================
  // 4. Timer Accelerator (Must be early to catch page timers)
  // ============================================
  try {
    const origSetTimeout = window.setTimeout.bind(window);
    const origSetInterval = window.setInterval.bind(window);
    
    (window as any).setTimeout = (cb: TimerHandler, delay?: number, ...args: any[]) => 
      origSetTimeout(cb, Math.min(delay || 0, 50), ...args);
    
    (window as any).setInterval = (cb: TimerHandler, delay?: number, ...args: any[]) => {
      // Don't accelerate very fast intervals or very slow ones (likely not countdown timers)
      if ((delay || 0) < 100 || (delay || 0) > 60000) {
        return origSetInterval(cb, delay, ...args);
      }
      return origSetInterval(cb, Math.min(delay || 0, 50), ...args);
    };
  } catch (e) {}

  // ============================================
  // 5. Fingerprint Spoofing
  // ============================================
  try {
    const sessionSeed = Math.random().toString(36).substring(2);
    const hash = (str: string) => {
      let h = 0;
      for (let i = 0; i < str.length; i++) {
        h = ((h << 5) - h) + str.charCodeAt(i) | 0;
      }
      return Math.abs(h);
    };
    
    // Navigator spoofing
    const coreCount = [4, 8, 12, 16][hash(sessionSeed + 'cores') % 4];
    const memSize = [4, 8, 16, 32][hash(sessionSeed + 'mem') % 4];
    
    Object.defineProperty(navigator, 'hardwareConcurrency', { 
      get: () => coreCount,
      configurable: true
    });
    Object.defineProperty(navigator, 'deviceMemory', { 
      get: () => memSize,
      configurable: true
    });
    
    // Canvas fingerprint noise
    const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function(type?: string, quality?: any) {
      const ctx = this.getContext('2d');
      if (ctx) {
        try {
          const d = ctx.getImageData(0, 0, Math.min(this.width, 10), Math.min(this.height, 10));
          for (let i = 0; i < d.data.length; i += 4) {
            d.data[i] += (hash(sessionSeed + i.toString()) % 3) - 1;
          }
          ctx.putImageData(d, 0, 0);
        } catch (e) {}
      }
      return origToDataURL.call(this, type, quality);
    };
  } catch (e) {}

  // ============================================
  // 6. Ad/Tracker Globals Spoofing
  // ============================================
  try {
    // Spoof googletag to prevent ad loading
    const fakeGoogletag = {
      cmd: [],
      pubads: () => ({
        addEventListener: () => {},
        enableSingleRequest: () => {},
        collapseEmptyDivs: () => {},
        setTargeting: () => fakeGoogletag.pubads(),
        refresh: () => {},
        getSlots: () => [],
        set: () => fakeGoogletag.pubads(),
      }),
      enableServices: () => {},
      defineSlot: () => ({
        addService: () => fakeGoogletag.defineSlot(),
        setTargeting: () => fakeGoogletag.defineSlot(),
        set: () => fakeGoogletag.defineSlot(),
      }),
      display: () => {},
      destroySlots: () => true,
    };
    
    Object.defineProperty(window, 'googletag', {
      get: () => fakeGoogletag,
      set: () => {},
      configurable: true,
    });

    // Block common ad/tracker globals
    const blockedGlobals = [
      'ga', '_gaq', '__gaTracker', 'GoogleAnalyticsObject',
      'fbq', '_fbq', 'FB',
      'adsbygoogle', '__cmp', '__tcfapi',
    ];
    
    blockedGlobals.forEach(name => {
      try {
        Object.defineProperty(window, name, {
          get: () => (() => {}),
          set: () => {},
          configurable: true,
        });
      } catch (e) {}
    });
  } catch (e) {}

  console.log(`[Ghost] Preload protection v${GHOST_VERSION} active`);
}

