import { create } from 'zustand';
import { webviewRegistry } from '../lib/webview-registry';

export interface Tab {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
}

export interface ProtectionStats {
  adsBlocked: number;
  trackersBlocked: number;
  scriptsAnalyzed: number;
  threatsDetected: number;
}

interface BrowserState {
  // Tabs
  tabs: Tab[];
  activeTabId: string | null;
  
  // Protection
  stats: ProtectionStats;
  protectionEnabled: boolean;
  vpnConnected: boolean;
  vpnLocation: string | null;
  
  // Actions
  createTab: (url?: string) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  updateTab: (id: string, updates: Partial<Tab>) => void;
  navigateTo: (url: string) => void;
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  
  // Protection actions
  setStats: (stats: ProtectionStats) => void;
  incrementStat: (stat: keyof ProtectionStats) => void;
  toggleProtection: () => void;
  setVpnStatus: (connected: boolean, location?: string) => void;
}

let tabCounter = 0;

const createTabId = () => `tab-${++tabCounter}-${Date.now()}`;

export const useBrowserStore = create<BrowserState>((set, get) => ({
  // Initial state
  tabs: [],
  activeTabId: null,
  stats: {
    adsBlocked: 0,
    trackersBlocked: 0,
    scriptsAnalyzed: 0,
    threatsDetected: 0,
  },
  protectionEnabled: true,
  vpnConnected: false,
  vpnLocation: null,

  // Tab actions
  createTab: (url = 'about:blank') => {
    const newTab: Tab = {
      id: createTabId(),
      url,
      title: 'New Tab',
      isLoading: url !== 'about:blank',
      canGoBack: false,
      canGoForward: false,
    };
    
    set(state => ({
      tabs: [...state.tabs, newTab],
      activeTabId: newTab.id,
    }));
  },

  closeTab: (id) => {
    const { tabs, activeTabId } = get();
    const index = tabs.findIndex(t => t.id === id);
    
    if (index === -1) return;
    
    // Unregister the webview
    webviewRegistry.unregister(id);
    
    const newTabs = tabs.filter(t => t.id !== id);
    
    // If closing active tab, activate adjacent one
    let newActiveId = activeTabId;
    if (activeTabId === id) {
      if (newTabs.length > 0) {
        newActiveId = newTabs[Math.min(index, newTabs.length - 1)]?.id ?? null;
      } else {
        newActiveId = null;
      }
    }
    
    set({
      tabs: newTabs,
      activeTabId: newActiveId,
    });
    
    // Create new tab if all closed
    if (newTabs.length === 0) {
      get().createTab();
    }
  },

  setActiveTab: (id) => {
    set({ activeTabId: id });
  },

  updateTab: (id, updates) => {
    set(state => ({
      tabs: state.tabs.map(t => 
        t.id === id ? { ...t, ...updates } : t
      ),
    }));
  },

  navigateTo: (url) => {
    const { activeTabId, updateTab } = get();
    if (!activeTabId) return;
    
    // Add protocol if missing
    let finalUrl = url;
    if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('about:')) {
      // Check if it looks like a URL or a search query
      if (url.includes('.') && !url.includes(' ')) {
        finalUrl = `https://${url}`;
      } else {
        finalUrl = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
      }
    }
    
    // Update the tab state
    updateTab(activeTabId, { url: finalUrl, isLoading: true });
    
    // Actually navigate the webview
    webviewRegistry.loadURL(activeTabId, finalUrl);
  },

  goBack: () => {
    const { activeTabId } = get();
    if (activeTabId) {
      webviewRegistry.goBack(activeTabId);
    }
  },

  goForward: () => {
    const { activeTabId } = get();
    if (activeTabId) {
      webviewRegistry.goForward(activeTabId);
    }
  },

  reload: () => {
    const { activeTabId, updateTab } = get();
    if (activeTabId) {
      updateTab(activeTabId, { isLoading: true });
      webviewRegistry.reload(activeTabId);
    }
  },

  // Protection actions
  setStats: (stats) => {
    set({ stats });
  },

  incrementStat: (stat) => {
    set(state => ({
      stats: {
        ...state.stats,
        [stat]: state.stats[stat] + 1,
      },
    }));
  },

  toggleProtection: () => {
    set(state => ({ protectionEnabled: !state.protectionEnabled }));
  },

  setVpnStatus: (connected, location) => {
    set({
      vpnConnected: connected,
      vpnLocation: location ?? null,
    });
  },
}));
