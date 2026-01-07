import { useRef, useEffect, useCallback } from 'react';
import { Tab } from './TabBar';

// ═══════════════════════════════════════════════════════════════════════════
// WebViewContainer - Manages webview lifecycle and events
// 
// Handles: Navigation, loading states, title/favicon updates, ad injection
// Performance: Minimal re-renders, efficient event handling
// ═══════════════════════════════════════════════════════════════════════════

interface WebViewContainerProps {
  tab: Tab;
  isActive: boolean;
  onTitleChange: (title: string) => void;
  onUrlChange: (url: string) => void;
  onFaviconChange: (favicon: string) => void;
  onLoadStart: () => void;
  onLoadStop: () => void;
  onNavigationStateChange: (canGoBack: boolean, canGoForward: boolean) => void;
}

// Keep track of registered webviews to avoid duplicate listeners
const registeredWebviews = new Set<string>();

export function WebViewContainer({
  tab,
  isActive,
  onTitleChange,
  onUrlChange,
  onFaviconChange,
  onLoadStart,
  onLoadStop,
  onNavigationStateChange,
}: WebViewContainerProps) {
  const webviewRef = useRef<HTMLWebViewElement | null>(null);
  const isNewTab = tab.url === 'ghost://newtab';

  // Setup webview event listeners
  const setupWebview = useCallback((webview: HTMLWebViewElement) => {
    if (!webview || registeredWebviews.has(tab.id)) return;
    registeredWebviews.add(tab.id);

    webview.addEventListener('did-start-loading', () => {
      onLoadStart();
    });

    webview.addEventListener('did-stop-loading', () => {
      onLoadStop();
      // Update navigation state
      const wv = webview as any;
      onNavigationStateChange(wv.canGoBack?.() ?? false, wv.canGoForward?.() ?? false);
    });

    webview.addEventListener('page-title-updated', (e: any) => {
      onTitleChange(e.title || 'Untitled');
    });

    webview.addEventListener('did-navigate', (e: any) => {
      onUrlChange(e.url);
    });

    webview.addEventListener('did-navigate-in-page', (e: any) => {
      onUrlChange(e.url);
    });

    webview.addEventListener('page-favicon-updated', (e: any) => {
      if (e.favicons?.length > 0) {
        onFaviconChange(e.favicons[0]);
      }
    });

    // Handle new window requests (popups)
    webview.addEventListener('new-window', (e: any) => {
      e.preventDefault();
      // Could emit an event to create a new tab here
    });
  }, [tab.id, onTitleChange, onUrlChange, onFaviconChange, onLoadStart, onLoadStop, onNavigationStateChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      registeredWebviews.delete(tab.id);
    };
  }, [tab.id]);

  // Don't render webview for new tab page
  if (isNewTab) {
    return null;
  }

  return (
    <webview
      ref={(el) => {
        if (el) {
          webviewRef.current = el as HTMLWebViewElement;
          setupWebview(el as HTMLWebViewElement);
        }
      }}
      src={tab.url}
      className="absolute inset-0 w-full h-full"
      style={{
        display: isActive ? 'flex' : 'none',
      }}
      // @ts-ignore - Electron webview attributes
      allowpopups="false"
      webpreferences="contextIsolation=yes"
    />
  );
}

// Utility functions for webview control
export const webviewActions = {
  goBack: (webview: HTMLWebViewElement | null) => {
    if (webview && (webview as any).canGoBack?.()) {
      (webview as any).goBack();
    }
  },
  
  goForward: (webview: HTMLWebViewElement | null) => {
    if (webview && (webview as any).canGoForward?.()) {
      (webview as any).goForward();
    }
  },
  
  reload: (webview: HTMLWebViewElement | null) => {
    (webview as any)?.reload?.();
  },
  
  stop: (webview: HTMLWebViewElement | null) => {
    (webview as any)?.stop?.();
  },
  
  loadURL: (webview: HTMLWebViewElement | null, url: string) => {
    (webview as any)?.loadURL?.(url);
  },
};
