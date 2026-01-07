import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('ghostAPI', {
  getStats: () => ipcRenderer.invoke('get-stats'),
  resetStats: () => ipcRenderer.invoke('reset-stats'),
  platform: process.platform,
});

declare global {
  interface Window {
    ghostAPI: {
      getStats: () => Promise<{
        adsBlocked: number;
        trackersBlocked: number;
        scriptsAnalyzed: number;
        threatsDetected: number;
      }>;
      resetStats: () => Promise<void>;
      platform: string;
    };
  }
}
