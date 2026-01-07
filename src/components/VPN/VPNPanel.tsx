import { useState } from 'react';
import { Zap, Shield, MapPin, WifiOff, ChevronDown, Check } from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// VPNPanel - VPN connection interface
// 
// Design: Clean server selection, connection status
// Performance: No continuous animations
// ═══════════════════════════════════════════════════════════════════════════

interface Server {
  id: string;
  name: string;
  country: string;
  city: string;
  ping: number;
  load: number;
}

const SERVERS: Server[] = [
  { id: 'us-ny', name: 'United States', country: 'US', city: 'New York', ping: 45, load: 32 },
  { id: 'us-la', name: 'United States', country: 'US', city: 'Los Angeles', ping: 78, load: 45 },
  { id: 'uk-ld', name: 'United Kingdom', country: 'GB', city: 'London', ping: 120, load: 28 },
  { id: 'nl-am', name: 'Netherlands', country: 'NL', city: 'Amsterdam', ping: 135, load: 41 },
  { id: 'de-fr', name: 'Germany', country: 'DE', city: 'Frankfurt', ping: 142, load: 35 },
  { id: 'jp-tk', name: 'Japan', country: 'JP', city: 'Tokyo', ping: 180, load: 22 },
  { id: 'sg-sg', name: 'Singapore', country: 'SG', city: 'Singapore', ping: 195, load: 18 },
  { id: 'au-sy', name: 'Australia', country: 'AU', city: 'Sydney', ping: 210, load: 25 },
];

interface VPNPanelProps {
  vpnConnected?: boolean;
  onConnect?: (server: Server) => void;
  onDisconnect?: () => void;
}

export function VPNPanel({ vpnConnected = false, onConnect, onDisconnect }: VPNPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedServer, setSelectedServer] = useState<Server | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connected, setConnected] = useState(vpnConnected);

  const handleConnect = async () => {
    if (connected) {
      setConnected(false);
      onDisconnect?.();
      return;
    }

    setIsConnecting(true);
    
    // Simulate connection delay
    await new Promise(r => setTimeout(r, 1500));
    
    const server = selectedServer || SERVERS[0];
    setConnected(true);
    onConnect?.(server);
    setIsConnecting(false);
  };

  const handleServerSelect = (server: Server) => {
    setSelectedServer(server);
    setIsExpanded(false);
  };

  const displayServer = selectedServer || SERVERS[0];

  return (
    <div 
      className="w-72 rounded-xl overflow-hidden animate-slide-down"
      style={{
        background: 'var(--ghost-surface)',
        border: '1px solid var(--ghost-border)',
      }}
    >
      {/* Header */}
      <div 
        className="p-4"
        style={{ borderBottom: '1px solid var(--ghost-border)' }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Zap 
              size={18} 
              style={{ color: connected ? 'var(--ghost-success)' : 'var(--ghost-text-muted)' }}
            />
            <span className="font-medium text-sm">Ghost VPN</span>
          </div>
          <div 
            className="flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full"
            style={{
              background: connected ? 'rgba(16, 185, 129, 0.1)' : 'var(--ghost-elevated)',
              color: connected ? 'var(--ghost-success)' : 'var(--ghost-text-muted)',
            }}
          >
            {connected ? (
              <>
                <Shield size={10} />
                <span>Protected</span>
              </>
            ) : (
              <>
                <WifiOff size={10} />
                <span>Unprotected</span>
              </>
            )}
          </div>
        </div>

        {/* Connect button */}
        <button
          onClick={handleConnect}
          disabled={isConnecting}
          className="w-full py-2.5 rounded-lg font-medium text-sm transition-colors"
          style={{
            background: connected ? 'var(--ghost-error)' : 'var(--ghost-success)',
            color: 'white',
            opacity: isConnecting ? 0.5 : 1,
            cursor: isConnecting ? 'not-allowed' : 'pointer',
          }}
        >
          {isConnecting ? (
            <span className="flex items-center justify-center gap-2">
              <div className="spinner" style={{ width: '14px', height: '14px', borderColor: 'rgba(255,255,255,0.3)', borderTopColor: 'white' }} />
              Connecting...
            </span>
          ) : connected ? (
            'Disconnect'
          ) : (
            'Connect'
          )}
        </button>
      </div>

      {/* Server selector */}
      <div className="p-4">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between p-3 rounded-lg transition-colors"
          style={{ background: 'var(--ghost-elevated)' }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: 'var(--ghost-card)' }}
            >
              <MapPin size={14} style={{ color: 'var(--ghost-text-secondary)' }} />
            </div>
            <div className="text-left">
              <div className="text-sm font-medium">{displayServer.city}</div>
              <div className="text-xs" style={{ color: 'var(--ghost-text-muted)' }}>{displayServer.name}</div>
            </div>
          </div>
          <ChevronDown 
            size={16} 
            style={{ 
              color: 'var(--ghost-text-muted)',
              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)',
              transition: 'transform 150ms var(--ease-out-quart)',
            }}
          />
        </button>

        {/* Server list */}
        {isExpanded && (
          <div className="mt-2 max-h-48 overflow-y-auto space-y-1">
            {SERVERS.map((server) => (
              <button
                key={server.id}
                onClick={() => handleServerSelect(server)}
                className="w-full flex items-center justify-between p-2 rounded-lg transition-colors"
                style={{
                  background: selectedServer?.id === server.id ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                  color: selectedServer?.id === server.id ? 'var(--ghost-accent)' : 'var(--ghost-text)',
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm">{server.city}</span>
                  <span className="text-xs" style={{ color: 'var(--ghost-text-muted)' }}>
                    {server.ping}ms
                  </span>
                </div>
                {selectedServer?.id === server.id && (
                  <Check size={14} />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Stats (when connected) */}
      {connected && (
        <div className="px-4 pb-4">
          <div className="grid grid-cols-2 gap-2">
            <div 
              className="p-2 rounded-lg text-center"
              style={{ background: 'var(--ghost-elevated)' }}
            >
              <div className="text-xs" style={{ color: 'var(--ghost-text-muted)' }}>Ping</div>
              <div className="text-sm font-mono">{displayServer.ping}ms</div>
            </div>
            <div 
              className="p-2 rounded-lg text-center"
              style={{ background: 'var(--ghost-elevated)' }}
            >
              <div className="text-xs" style={{ color: 'var(--ghost-text-muted)' }}>Load</div>
              <div className="text-sm font-mono">{displayServer.load}%</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

