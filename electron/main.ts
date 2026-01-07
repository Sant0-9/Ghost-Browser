import { app, BrowserWindow, session, ipcMain, Menu, WebContents } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

let mainWindow: BrowserWindow | null = null;

let stats = {
  adsBlocked: 0,
  trackersBlocked: 0,
};

function loadInjectionScript(): string {
  try {
    const scriptPath = path.join(__dirname, '../../injection/index.js');
    if (fs.existsSync(scriptPath)) {
      return fs.readFileSync(scriptPath, 'utf-8');
    }
  } catch (e) {}
  return '';
}

const INJECTION_SCRIPT = loadInjectionScript();

// Comprehensive ad/tracker/scam domain list
const BLOCKED_DOMAINS = [
  // Google Ads
  'doubleclick.net', 'googlesyndication.com', 'googleadservices.com',
  'google-analytics.com', 'googletagmanager.com', 'googletagservices.com',
  'pagead2.googlesyndication.com', 'adservice.google.com',
  
  // Facebook
  'facebook.net', 'connect.facebook.net', 'pixel.facebook.com',
  
  // Major Ad Networks
  'amazon-adsystem.com', 'adnxs.com', 'rubiconproject.com',
  'pubmatic.com', 'criteo.com', 'outbrain.com', 'taboola.com',
  'adsrvr.org', 'adform.net', 'advertising.com', 'openx.net',
  'smartadserver.com', 'casalemedia.com', 'lijit.com', 'contextweb.com',
  'turn.com', 'yieldmo.com', 'bidswitch.net', 'spotxchange.com',
  
  // Pop-up/Pop-under Networks (common on streaming sites)
  'popads.net', 'popcash.net', 'propellerads.com', 'propellerpops.com',
  'exoclick.com', 'exosrv.com', 'juicyads.com', 'trafficjunky.com',
  'trafficstars.com', 'clickadu.com', 'clickaine.com', 'hilltopads.net',
  'adsterra.com', 'adsterratools.com', 'pushprofit.net', 'pushnami.com',
  'pushcrew.com', 'onesignal.com', 'pushwoosh.com', 'pushape.com',
  
  // Streaming Site Specific Ads
  'streamtape.com/ad', 'vidoza.net/ad', 'doodstream.com/ad',
  'voe.sx/ad', 'mixdrop.co/ad', 'upstream.to/ad',
  'betteradsserving.com', 'betteradserver.com', 'adskeeper.com',
  'mgid.com', 'revcontent.com', 'content.ad', 'contentabc.com',
  
  // Scam/Malware
  'adf.ly', 'linkbucks.com', 'sh.st', 'bc.vc', 'ouo.io',
  'clk.ink', 'shorte.st', 'adfoc.us', 'tinyurl5.com',
  'urlcash.net', 'adbooth.com', 'linkbee.com', 'adyou.me',
  
  // Crypto miners
  'coinhive.com', 'coin-hive.com', 'authedmine.com', 'crypto-loot.com',
  
  // Tracking
  'hotjar.com', 'fullstory.com', 'mouseflow.com', 'luckyorange.com',
  'crazyegg.com', 'clicktale.com', 'inspectlet.com', 'logrocket.com',
  'mixpanel.com', 'amplitude.com', 'segment.io', 'heap.io',
  
  // More streaming/piracy site specific
  'viads.net', 'vidads.net', 'ad4msan.com', 'adsco.re',
  'padsdel.com', 'go.onclasrv.com', 'onclkds.com', 'onclickads.net',
  'offerimage.com', 'adexchangegate.com', 'adexchangemachine.com',
  'tsyndicate.com', 'adtng.com', 'adxpremium.com',
  
  // Fake download buttons
  'download-button', 'downloadbtn', 'fake-download',
];

// URL patterns to block (regex)
const BLOCKED_PATTERNS = [
  /\/ads?\//i,
  /\/advert/i,
  /\/banner/i,
  /\/pop(up|under)/i,
  /\/track(er|ing)?/i,
  /\.gif\?.*click/i,
  /\/pixel\./i,
  /\/beacon\./i,
  /\/analytics\//i,
  /\/telemetry/i,
  /\/collect\?/i,
  /prebid/i,
  /\/rtb\//i,
  /\/vast\//i,
  /\/vpaid\//i,
  /\/sponsor/i,
];

// Resource types commonly used for ads
const AD_RESOURCE_TYPES = ['sub_frame', 'script', 'image', 'xmlhttprequest'];

function shouldBlockUrl(url: string, resourceType?: string): boolean {
  const lowerUrl = url.toLowerCase();
  
  // Check blocked domains
  if (BLOCKED_DOMAINS.some(domain => lowerUrl.includes(domain))) {
    return true;
  }
  
  // Check patterns
  if (BLOCKED_PATTERNS.some(pattern => pattern.test(lowerUrl))) {
    return true;
  }
  
  // Block suspicious iframe sources
  if (resourceType === 'sub_frame') {
    // Block if iframe URL is from different domain and looks adish
    if (lowerUrl.includes('ad') || lowerUrl.includes('banner') || 
        lowerUrl.includes('pop') || lowerUrl.includes('click')) {
      return true;
    }
  }
  
  return false;
}

function setupAdBlockingForSession(ses: Electron.Session): void {
  ses.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (details, callback) => {
    const shouldBlock = shouldBlockUrl(details.url, details.resourceType);
    
    if (shouldBlock) {
      stats.adsBlocked++;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('stats-update', stats);
      }
      callback({ cancel: true });
    } else {
      callback({ cancel: false });
    }
  });

  // Block tracking headers
  ses.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = { ...details.requestHeaders };
    
    // Remove tracking headers
    delete headers['X-Requested-With'];
    
    // Spoof referrer for ad networks
    if (details.url.toLowerCase().includes('ad')) {
      delete headers['Referer'];
    }
    
    callback({ requestHeaders: headers });
  });
}

function createWindow(): void {
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#000000',
    frame: true,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webviewTag: true,
      sandbox: false,
    },
  });

  const isDev = !app.isPackaged;

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  // Setup blocking for main session
  setupAdBlockingForSession(session.defaultSession);

  setupWebviewProtection();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function setupWebviewProtection(): void {
  const processedSessions = new Set<string>();

  app.on('web-contents-created', (_event, contents) => {
    // Handle webview contents
    if (contents.getType() === 'webview') {
      // Apply ad blocking to webview session
      const webviewSession = contents.session;
      const sessionId = webviewSession.storagePath || 'default-webview';
      
      if (!processedSessions.has(sessionId)) {
        processedSessions.add(sessionId);
        setupAdBlockingForSession(webviewSession);
      }

      // Inject protection script
      contents.on('dom-ready', () => {
        if (INJECTION_SCRIPT) {
          contents.executeJavaScript(INJECTION_SCRIPT).catch(() => {});
        }
        
        // Also inject CSS to hide common ad elements
        contents.insertCSS(`
          /* Hide common ad containers */
          [class*="ad-container"], [class*="ad-wrapper"], [class*="ad-banner"],
          [id*="ad-container"], [id*="ad-wrapper"], [id*="ad-banner"],
          [class*="advertisement"], [id*="advertisement"],
          .adsbygoogle, ins.adsbygoogle,
          [data-ad], [data-ads], [data-ad-slot],
          /* Fake download buttons */
          a[href*="download"][class*="btn"]:not([href*="github"]):not([href*="sourceforge"]),
          .download-btn:not([href*="official"]),
          /* Pop-up triggers */
          [onclick*="window.open"], [onclick*="popup"],
          /* Overlay ads */
          [class*="overlay"][class*="ad"], [id*="overlay"][id*="ad"],
          /* Sticky ads */
          [class*="sticky"][class*="ad"], [class*="fixed"][class*="ad"]
          {
            display: none !important;
            visibility: hidden !important;
            height: 0 !important;
            width: 0 !important;
            opacity: 0 !important;
            pointer-events: none !important;
          }
          
          /* Prevent body scroll lock from ad scripts */
          body, html {
            overflow: auto !important;
          }
        `).catch(() => {});
      });

      // Block new windows (pop-ups)
      contents.setWindowOpenHandler(({ url }) => {
        // Check if this is an ad popup
        if (shouldBlockUrl(url)) {
          stats.adsBlocked++;
          return { action: 'deny' };
        }
        // For legitimate links, could open in new tab instead
        // For now, deny all popups
        return { action: 'deny' };
      });
    }
  });
}

ipcMain.handle('get-stats', () => stats);

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
