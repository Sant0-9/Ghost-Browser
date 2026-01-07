/**
 * Debugger Trap Killer
 * 
 * Multi-level neutralization of debugger statements:
 * Level 1: Remove from source code before execution
 * Level 2: Override Function constructor to filter debugger
 * Level 3: Patch eval() to strip debugger statements
 * Level 4: Intercept setTimeout/setInterval strings
 */
(function() {
  'use strict';
  
  if (window.__ghostDebuggerKillerApplied) return;
  window.__ghostDebuggerKillerApplied = true;

  // Regex patterns to match debugger statements
  const debuggerPatterns = [
    /debugger\s*;?/gi,
    /\bdebugger\b/gi,
  ];
  
  // Remove debugger statements from code
  function stripDebugger(code) {
    if (typeof code !== 'string') return code;
    let cleaned = code;
    debuggerPatterns.forEach(pattern => {
      cleaned = cleaned.replace(pattern, '/* [Ghost: debugger removed] */');
    });
    return cleaned;
  }

  // ============================================
  // Level 1: Override Function Constructor
  // ============================================
  const OriginalFunction = Function;
  
  const FunctionProxy = function(...args) {
    if (args.length > 0) {
      const lastIndex = args.length - 1;
      if (typeof args[lastIndex] === 'string') {
        args[lastIndex] = stripDebugger(args[lastIndex]);
      }
    }
    return OriginalFunction.apply(this, args);
  };
  
  FunctionProxy.prototype = OriginalFunction.prototype;
  FunctionProxy.prototype.constructor = FunctionProxy;
  
  // Copy static properties
  Object.setPrototypeOf(FunctionProxy, OriginalFunction);
  
  window.Function = FunctionProxy;

  // ============================================
  // Level 2: Override eval()
  // ============================================
  const originalEval = window.eval;
  
  window.eval = function(code) {
    if (typeof code === 'string') {
      code = stripDebugger(code);
    }
    return originalEval.call(window, code);
  };
  
  // Make it look native
  Object.defineProperty(window.eval, 'toString', {
    value: () => 'function eval() { [native code] }',
    writable: false
  });

  // ============================================
  // Level 3: Override setTimeout/setInterval
  // ============================================
  const originalSetTimeout = window.setTimeout;
  const originalSetInterval = window.setInterval;
  
  window.setTimeout = function(callback, delay, ...args) {
    if (typeof callback === 'string') {
      callback = stripDebugger(callback);
    }
    return originalSetTimeout.call(window, callback, delay, ...args);
  };
  
  window.setInterval = function(callback, delay, ...args) {
    if (typeof callback === 'string') {
      callback = stripDebugger(callback);
    }
    return originalSetInterval.call(window, callback, delay, ...args);
  };

  // ============================================
  // Level 4: Prevent Infinite Loop Debugger Traps
  // ============================================
  // Some sites use while(true) { debugger; } patterns
  // This is handled by the DevTools skip all pauses setting
  // but we also try to detect and kill such loops
  
  const originalWhile = function() {};
  
  // Monitor for excessive debugger calls
  let debuggerCallCount = 0;
  let lastDebuggerTime = 0;
  
  // Add a marker for debugger detection
  Object.defineProperty(window, '__debuggerAttempt', {
    get: () => {
      const now = Date.now();
      if (now - lastDebuggerTime < 100) {
        debuggerCallCount++;
        if (debuggerCallCount > 5) {
          console.warn('[Ghost] Detected debugger spam, blocking...');
          throw new Error('[Ghost] Debugger trap blocked');
        }
      } else {
        debuggerCallCount = 1;
      }
      lastDebuggerTime = now;
      return undefined;
    },
    set: () => {}
  });

  // ============================================
  // Level 5: Script Element Interception
  // ============================================
  const originalCreateElement = document.createElement.bind(document);
  
  document.createElement = function(tagName, options) {
    const element = originalCreateElement(tagName, options);
    
    if (tagName.toLowerCase() === 'script') {
      // Intercept textContent and innerHTML setters
      const originalTextContentDesc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
      const originalInnerHTMLDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
      
      let interceptedContent = '';
      
      Object.defineProperty(element, 'textContent', {
        get: () => interceptedContent,
        set: (value) => {
          interceptedContent = stripDebugger(value);
          originalTextContentDesc.set.call(element, interceptedContent);
        }
      });
      
      Object.defineProperty(element, 'innerHTML', {
        get: () => interceptedContent,
        set: (value) => {
          interceptedContent = stripDebugger(value);
          originalInnerHTMLDesc.set.call(element, interceptedContent);
        }
      });
    }
    
    return element;
  };

  console.log('[Ghost] Debugger killer active');
})();

