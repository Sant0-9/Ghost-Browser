import { useState, useRef, useEffect, useCallback } from 'react';
import { TabBar, Tab } from './components/Browser/TabBar';
import { AddressBar } from './components/Browser/AddressBar';
import { NewTabPage } from './components/Browser/NewTabPage';
import { StatusBar } from './components/StatusBar/StatusBar';
import { ShieldOverlay } from './components/Shield/ShieldOverlay';
import { VPNPanel } from './components/VPN/VPNPanel';

// ═══════════════════════════════════════════════════════════════════════════
// GHOST BROWSER - Main Application
// 
// "Chrome, but the rich kid from 2035"
// 
// Architecture:
// - TabBar: Tab management with container support
// - AddressBar: Navigation + protection indicators
// - WebView: Chromium-based page rendering
// - StatusBar: Real-time protection stats
// - Overlays: Shield dashboard, VPN panel
// ═══════════════════════════════════════════════════════════════════════════

const NEW_TAB_URL = 'ghost://newtab';

function App() {
  // ═══════════════════════════════════════════════════════════════════════
  // State
  // ═══════════════════════════════════════════════════════════════════════

  const [tabs, setTabs] = useState<Tab[]>([
    { id: '1', title: 'New Tab', url: NEW_TAB_URL, isLoading: false, container: 'none' }
  ]);
  const [activeTabId, setActiveTabId] = useState('1');
  
  // Protection state
  const [stats, setStats] = useState({
    adsBlocked: 47,
    trackersBlocked: 23,
    scriptsAnalyzed: 156,
    cookiesAutoRejected: 12,
    fingerprintProtected: true,
    webrtcBlocked: true,
  });
  const [protectionEnabled, setProtectionEnabled] = useState(true);
  
  // VPN state
  const [vpnConnected, setVpnConnected] = useState(false);
  const [vpnLocation, setVpnLocation] = useState<string | undefined>();
  
  // Use setters in VPN handler
  const handleVpnConnect = (location: string) => {
    setVpnConnected(true);
    setVpnLocation(location);
  };
  
  const handleVpnDisconnect = () => {
    setVpnConnected(false);
    setVpnLocation(undefined);
  };
  
  // UI state
  const [showShield, setShowShield] = useState(false);
  const [showVPN, setShowVPN] = useState(false);
  
  // Refs
  const webviewRefs = useRef<Map<string, HTMLWebViewElement>>(new Map());
  const tabIdCounter = useRef(1);

  // ═══════════════════════════════════════════════════════════════════════
  // Derived state
  // ═══════════════════════════════════════════════════════════════════════

  const activeTab = tabs.find(t => t.id === activeTabId);
  const isNewTab = activeTab?.url === NEW_TAB_URL;
  const isSecure = activeTab?.url?.startsWith('https://') ?? false;
  
  // Navigation state from active webview
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);

  // ═══════════════════════════════════════════════════════════════════════
  // Tab management
  // ═══════════════════════════════════════════════════════════════════════

  const createTab = useCallback((container: Tab['container'] = 'none') => {
    const newId = String(++tabIdCounter.current);
    const newTab: Tab = {
      id: newId,
      title: 'New Tab',
      url: NEW_TAB_URL,
      isLoading: false,
      container,
    };
    setTabs(prev => [...prev, newTab]);
    setActiveTabId(newId);
  }, []);

  const closeTab = useCallback((id: string) => {
    setTabs(prev => {
      if (prev.length === 1) return prev;
      
      const idx = prev.findIndex(t => t.id === id);
      const newTabs = prev.filter(t => t.id !== id);
      
      // If closing active tab, activate adjacent
      if (id === activeTabId) {
        const newActiveIdx = Math.min(idx, newTabs.length - 1);
        setActiveTabId(newTabs[newActiveIdx].id);
      }
      
      // Cleanup webview ref
      webviewRefs.current.delete(id);
      
      return newTabs;
    });
  }, [activeTabId]);

  const updateTab = useCallback((id: string, updates: Partial<Tab>) => {
    setTabs(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  }, []);

  // ═══════════════════════════════════════════════════════════════════════
  // Navigation
  // ═══════════════════════════════════════════════════════════════════════

  const navigate = useCallback((input: string) => {
    let url = input.trim();
    if (!url) return;

    // Determine if URL or search query
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('ghost://')) {
      if (url.includes('.') && !url.includes(' ')) {
        url = 'https://' + url;
      } else {
        url = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
      }
    }

    updateTab(activeTabId, { url, title: 'Loading...', isLoading: true });

    const webview = webviewRefs.current.get(activeTabId);
    if (webview && url.startsWith('http')) {
      (webview as any).loadURL(url);
    }
    
    // Increment blocked count (simulated)
    setStats(prev => ({
      ...prev,
      adsBlocked: prev.adsBlocked + Math.floor(Math.random() * 5),
      trackersBlocked: prev.trackersBlocked + Math.floor(Math.random() * 3),
    }));
  }, [activeTabId, updateTab]);

  const goBack = useCallback(() => {
    const wv = webviewRefs.current.get(activeTabId);
    if (wv && (wv as any).canGoBack?.()) (wv as any).goBack();
  }, [activeTabId]);

  const goForward = useCallback(() => {
    const wv = webviewRefs.current.get(activeTabId);
    if (wv && (wv as any).canGoForward?.()) (wv as any).goForward();
  }, [activeTabId]);

  const reload = useCallback(() => {
    const wv = webviewRefs.current.get(activeTabId);
    if (wv) (wv as any).reload();
  }, [activeTabId]);

  const stop = useCallback(() => {
    const wv = webviewRefs.current.get(activeTabId);
    if (wv) (wv as any).stop();
  }, [activeTabId]);

  // ═══════════════════════════════════════════════════════════════════════
  // Webview setup
  // ═══════════════════════════════════════════════════════════════════════

  const setupWebview = useCallback((tabId: string, webview: HTMLWebViewElement) => {
    if (!webview || webviewRefs.current.has(tabId)) return;
    webviewRefs.current.set(tabId, webview);

    webview.addEventListener('did-start-loading', () => {
      updateTab(tabId, { isLoading: true });
    });

    webview.addEventListener('did-stop-loading', () => {
      updateTab(tabId, { isLoading: false });
      const wv = webview as any;
      if (tabId === activeTabId) {
        setCanGoBack(wv.canGoBack?.() ?? false);
        setCanGoForward(wv.canGoForward?.() ?? false);
      }
    });

    webview.addEventListener('page-title-updated', (e: any) => {
      updateTab(tabId, { title: e.title || 'Untitled' });
    });

    webview.addEventListener('did-navigate', (e: any) => {
      updateTab(tabId, { url: e.url });
    });

    webview.addEventListener('page-favicon-updated', (e: any) => {
      if (e.favicons?.length > 0) {
        updateTab(tabId, { favicon: e.favicons[0] });
      }
    });
  }, [activeTabId, updateTab]);

  // Update navigation state when active tab changes
  useEffect(() => {
    const wv = webviewRefs.current.get(activeTabId);
    if (wv) {
      setCanGoBack((wv as any).canGoBack?.() ?? false);
      setCanGoForward((wv as any).canGoForward?.() ?? false);
    } else {
      setCanGoBack(false);
      setCanGoForward(false);
    }
  }, [activeTabId]);

  // ═══════════════════════════════════════════════════════════════════════
  // Render
  // ═══════════════════════════════════════════════════════════════════════

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden select-none">
      {/* Tab Bar */}
      <TabBar
        tabs={tabs}
        activeTabId={activeTabId}
        onTabSelect={setActiveTabId}
        onTabClose={closeTab}
        onNewTab={createTab}
      />

      {/* Address Bar */}
      <AddressBar
        url={activeTab?.url ?? ''}
        isLoading={activeTab?.isLoading ?? false}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        isSecure={isSecure}
        blockedCount={stats.adsBlocked + stats.trackersBlocked}
        vpnConnected={vpnConnected}
        vpnLocation={vpnLocation}
        onNavigate={navigate}
        onBack={goBack}
        onForward={goForward}
        onReload={reload}
        onStop={stop}
        onShieldClick={() => setShowShield(true)}
        onVpnClick={() => setShowVPN(true)}
        onMenuClick={() => {}}
      />

      {/* Content Area */}
      <div className="flex-1 relative" style={{ background: 'var(--ghost-black)' }}>
        {/* New Tab Page */}
        {isNewTab && (
          <NewTabPage onNavigate={navigate} />
        )}

        {/* Webviews */}
        {tabs.map(tab => (
          tab.url !== NEW_TAB_URL && (
            <webview
              key={tab.id}
              ref={(el) => el && setupWebview(tab.id, el as unknown as HTMLWebViewElement)}
              src={tab.url}
              className="absolute inset-0 w-full h-full"
              style={{ display: tab.id === activeTabId && !isNewTab ? 'flex' : 'none' }}
              // @ts-ignore
              allowpopups="false"
            />
          )
        ))}
      </div>

      {/* Status Bar */}
      <StatusBar
        protectionEnabled={protectionEnabled}
        blockedCount={stats.adsBlocked + stats.trackersBlocked}
        vpnConnected={vpnConnected}
        vpnLocation={vpnLocation}
      />

      {/* Shield Overlay */}
      <ShieldOverlay
        isOpen={showShield}
        onClose={() => setShowShield(false)}
        stats={stats}
        protectionEnabled={protectionEnabled}
        onToggleProtection={() => setProtectionEnabled(p => !p)}
      />

      {/* VPN Panel */}
      {showVPN && (
        <>
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setShowVPN(false)}
          />
          <div className="fixed top-14 right-2 z-50">
            <VPNPanel 
              vpnConnected={vpnConnected}
              onConnect={(server) => handleVpnConnect(server.city)}
              onDisconnect={handleVpnDisconnect}
            />
          </div>
        </>
      )}
    </div>
  );
}

export default App;
