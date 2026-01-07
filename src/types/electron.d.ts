/// <reference types="react" />

declare namespace Electron {
  interface WebviewTag extends HTMLElement {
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
    addEventListener(event: string, listener: (e: any) => void, options?: AddEventListenerOptions): void;
    removeEventListener(event: string, listener: (e: any) => void): void;
  }
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      webview: React.DetailedHTMLProps<
        React.HTMLAttributes<Electron.WebviewTag> & {
          src?: string;
          allowpopups?: string;
          webpreferences?: string;
          partition?: string;
          preload?: string;
        },
        Electron.WebviewTag
      >;
    }
  }
}

export {};

