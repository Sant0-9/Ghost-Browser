import { useRef, useState } from 'react';
import { X, Plus, Globe } from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// TabBar Component - Premium tab management
// 
// Design: Floating pills, container colors, smooth micro-interactions
// Performance: CSS transforms only, no shadows on hover
// ═══════════════════════════════════════════════════════════════════════════

export interface Tab {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  isLoading: boolean;
  container: 'personal' | 'work' | 'shopping' | 'banking' | 'none';
}

interface TabBarProps {
  tabs: Tab[];
  activeTabId: string;
  onTabSelect: (id: string) => void;
  onTabClose: (id: string) => void;
  onNewTab: (container?: Tab['container']) => void;
}

const CONTAINER_COLORS: Record<Tab['container'], string> = {
  personal: 'var(--container-personal)',
  work: 'var(--container-work)',
  shopping: 'var(--container-shopping)',
  banking: 'var(--container-banking)',
  none: 'transparent',
};

export function TabBar({ tabs, activeTabId, onTabSelect, onTabClose, onNewTab }: TabBarProps) {
  const tabsRef = useRef<HTMLDivElement>(null);
  const [hoveredTabId, setHoveredTabId] = useState<string | null>(null);

  const handleMiddleClick = (e: React.MouseEvent, tabId: string) => {
    if (e.button === 1) {
      e.preventDefault();
      onTabClose(tabId);
    }
  };

  return (
    <div 
      className="flex items-center h-11 px-2 bg-[var(--ghost-black)]"
      style={{ borderBottom: '1px solid var(--ghost-border)' }}
    >
      {/* Tabs container */}
      <div 
        ref={tabsRef}
        className="flex items-center gap-1 flex-1 overflow-x-auto scrollbar-none"
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTabId;
          const isHovered = tab.id === hoveredTabId;
          const showClose = isActive || isHovered;
          
          return (
            <div
              key={tab.id}
              className="tab group"
              style={{
                minWidth: '120px',
                maxWidth: '200px',
                background: isActive ? 'var(--ghost-card)' : 'transparent',
                animationDelay: `${index * 30}ms`,
              }}
              onClick={() => onTabSelect(tab.id)}
              onMouseDown={(e) => handleMiddleClick(e, tab.id)}
              onMouseEnter={() => setHoveredTabId(tab.id)}
              onMouseLeave={() => setHoveredTabId(null)}
            >
              {/* Container color indicator */}
              {tab.container !== 'none' && (
                <div 
                  className="tab-container-indicator"
                  style={{ background: CONTAINER_COLORS[tab.container] }}
                />
              )}
              
              {/* Favicon or loading spinner */}
              <div className="w-4 h-4 flex-shrink-0 flex items-center justify-center mr-2">
                {tab.isLoading ? (
                  <div className="spinner" />
                ) : tab.favicon ? (
                  <img 
                    src={tab.favicon} 
                    alt="" 
                    className="w-4 h-4 rounded"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <Globe size={14} className="text-[var(--ghost-text-muted)]" />
                )}
              </div>
              
              {/* Title */}
              <span 
                className="flex-1 text-xs truncate"
                style={{ 
                  color: isActive ? 'var(--ghost-text)' : 'var(--ghost-text-secondary)',
                  fontWeight: isActive ? 500 : 400,
                }}
              >
                {tab.title || 'New Tab'}
              </span>
              
              {/* Close button */}
              <button
                className="ghost-btn ghost-icon-btn ml-1"
                style={{
                  width: '18px',
                  height: '18px',
                  opacity: showClose ? 1 : 0,
                  transform: showClose ? 'scale(1)' : 'scale(0.8)',
                  pointerEvents: showClose ? 'auto' : 'none',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (tabs.length > 1) onTabClose(tab.id);
                }}
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>
      
      {/* New tab button */}
      <button
        className="ghost-btn ghost-icon-btn ml-1 flex-shrink-0"
        onClick={() => onNewTab('none')}
        title="New tab"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

// Hide scrollbar utility
const style = document.createElement('style');
style.textContent = `
  .scrollbar-none::-webkit-scrollbar { display: none; }
  .scrollbar-none { -ms-overflow-style: none; scrollbar-width: none; }
`;
document.head.appendChild(style);
