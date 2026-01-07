/**
 * Ghost Browser - Webview Preload Script
 * 
 * This script runs BEFORE any page content loads
 */
'use strict';

if (!window.__ghostPreloadApplied) {
  window.__ghostPreloadApplied = true;

  // DevTools Cloaking
  try {
    Object.defineProperty(window, 'outerWidth', { get: () => window.innerWidth, configurable: true });
    Object.defineProperty(window, 'outerHeight', { get: () => window.innerHeight, configurable: true });
    ['Firebug', '__REACT_DEVTOOLS_GLOBAL_HOOK__', '__VUE_DEVTOOLS_GLOBAL_HOOK__'].forEach(n => {
      Object.defineProperty(window, n, { get: () => undefined, set: () => {}, configurable: true });
    });
  } catch (e) {}

  // Debugger Killer
  try {
    const strip = c => typeof c === 'string' ? c.replace(/debugger\s*;?/gi, '') : c;
    const OF = Function;
    window.Function = function(...a) {
      if (a.length > 0) a[a.length - 1] = strip(a[a.length - 1]);
      return OF.apply(this, a);
    };
    window.Function.prototype = OF.prototype;
    const oe = window.eval;
    window.eval = c => oe.call(window, strip(c));
  } catch (e) {}

  // WebRTC Block
  try {
    window.RTCPeerConnection = undefined;
    window.webkitRTCPeerConnection = undefined;
    window.mozRTCPeerConnection = undefined;
  } catch (e) {}

  // Timer Accelerator
  try {
    const ost = window.setTimeout.bind(window);
    const osi = window.setInterval.bind(window);
    window.setTimeout = (cb, d, ...a) => ost(cb, Math.min(d || 0, 50), ...a);
    window.setInterval = (cb, d, ...a) => {
      if ((d || 0) < 100 || (d || 0) > 60000) return osi(cb, d, ...a);
      return osi(cb, Math.min(d || 0, 50), ...a);
    };
  } catch (e) {}

  // Fingerprint Spoofing
  try {
    const seed = Math.random().toString(36).substring(2);
    const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = ((h << 5) - h) + s.charCodeAt(i) | 0; return Math.abs(h); };
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => [4,8,12,16][hash(seed+'c')%4], configurable: true });
    Object.defineProperty(navigator, 'deviceMemory', { get: () => [4,8,16,32][hash(seed+'m')%4], configurable: true });
  } catch (e) {}

  // Ad Globals Spoofing
  try {
    const fg = {
      cmd: [],
      pubads: () => ({ addEventListener:()=>{}, enableSingleRequest:()=>{}, collapseEmptyDivs:()=>{}, setTargeting:()=>fg.pubads(), refresh:()=>{}, getSlots:()=>[], set:()=>fg.pubads() }),
      enableServices: () => {},
      defineSlot: () => ({ addService:()=>fg.defineSlot(), setTargeting:()=>fg.defineSlot(), set:()=>fg.defineSlot() }),
      display: () => {},
      destroySlots: () => true,
    };
    Object.defineProperty(window, 'googletag', { get: () => fg, set: () => {}, configurable: true });
    ['ga','_gaq','__gaTracker','GoogleAnalyticsObject','fbq','_fbq','adsbygoogle','__cmp','__tcfapi'].forEach(n => {
      try { Object.defineProperty(window, n, { get: () => (() => {}), set: () => {}, configurable: true }); } catch(e) {}
    });
  } catch (e) {}

  console.log('[Ghost] Preload active');
}

