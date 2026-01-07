/**
 * WebView Registry
 * 
 * Manages references to webview elements so store actions can control them.
 */

interface WebViewElement extends HTMLElement {
  src: string;
  loadURL(url: string): Promise<void>;
  getURL(): string;
  getTitle(): string;
  isLoading(): boolean;
  canGoBack(): boolean;
  canGoForward(): boolean;
  goBack(): void;
  goForward(): void;
  reload(): void;
  stop(): void;
  executeJavaScript(code: string): Promise<unknown>;
}

class WebViewRegistry {
  private webviews: Map<string, WebViewElement> = new Map();
  
  register(tabId: string, webview: WebViewElement) {
    this.webviews.set(tabId, webview);
  }
  
  unregister(tabId: string) {
    this.webviews.delete(tabId);
  }
  
  get(tabId: string): WebViewElement | undefined {
    return this.webviews.get(tabId);
  }
  
  goBack(tabId: string): boolean {
    const webview = this.webviews.get(tabId);
    if (webview && webview.canGoBack()) {
      webview.goBack();
      return true;
    }
    return false;
  }
  
  goForward(tabId: string): boolean {
    const webview = this.webviews.get(tabId);
    if (webview && webview.canGoForward()) {
      webview.goForward();
      return true;
    }
    return false;
  }
  
  reload(tabId: string): boolean {
    const webview = this.webviews.get(tabId);
    if (webview) {
      webview.reload();
      return true;
    }
    return false;
  }
  
  stop(tabId: string): boolean {
    const webview = this.webviews.get(tabId);
    if (webview) {
      webview.stop();
      return true;
    }
    return false;
  }
  
  loadURL(tabId: string, url: string): boolean {
    const webview = this.webviews.get(tabId);
    if (webview) {
      webview.loadURL(url).catch(() => {});
      return true;
    }
    return false;
  }
}

// Singleton instance
export const webviewRegistry = new WebViewRegistry();



