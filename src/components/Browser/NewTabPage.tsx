import { useState, useRef, KeyboardEvent, useEffect } from 'react';
import { Search } from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// NewTabPage - Premium new tab experience
// 
// Design: Minimal, focused, cinematic entrance
// Performance: One-time entrance animation, no continuous effects
// ═══════════════════════════════════════════════════════════════════════════

interface NewTabPageProps {
  onNavigate: (url: string) => void;
}

interface Shortcut {
  name: string;
  url: string;
  letter: string;
  color: string;
}

const SHORTCUTS: Shortcut[] = [
  { name: 'YouTube', url: 'https://youtube.com', letter: 'Y', color: '#ff0000' },
  { name: 'GitHub', url: 'https://github.com', letter: 'G', color: '#f0f0f0' },
  { name: 'Reddit', url: 'https://reddit.com', letter: 'R', color: '#ff4500' },
  { name: 'Twitter', url: 'https://x.com', letter: 'X', color: '#ffffff' },
  { name: 'Wikipedia', url: 'https://wikipedia.org', letter: 'W', color: '#f0f0f0' },
  { name: 'Amazon', url: 'https://amazon.com', letter: 'A', color: '#ff9900' },
  { name: 'Netflix', url: 'https://netflix.com', letter: 'N', color: '#e50914' },
  { name: 'Twitch', url: 'https://twitch.tv', letter: 'T', color: '#9146ff' },
];

export function NewTabPage({ onNavigate }: NewTabPageProps) {
  const [query, setQuery] = useState('');
  const [showContent, setShowContent] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Staggered entrance animation
  useEffect(() => {
    const timer = setTimeout(() => setShowContent(true), 50);
    inputRef.current?.focus();
    return () => clearTimeout(timer);
  }, []);

  const handleSearch = () => {
    const value = query.trim();
    if (!value) return;

    // Check if it's a URL or search query
    if (value.includes('.') && !value.includes(' ')) {
      onNavigate(value.startsWith('http') ? value : `https://${value}`);
    } else {
      onNavigate(`https://www.google.com/search?q=${encodeURIComponent(value)}`);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center bg-[var(--ghost-black)]">
      {/* Main content - centered */}
      <div 
        className="flex flex-col items-center pt-[15vh] w-full max-w-xl px-6"
        style={{
          opacity: showContent ? 1 : 0,
          transform: showContent ? 'translateY(0)' : 'translateY(12px)',
          transition: 'opacity 400ms var(--ease-out-expo), transform 400ms var(--ease-out-expo)',
        }}
      >
        {/* Logo */}
        <div 
          className="text-6xl mb-8 select-none"
          style={{
            opacity: showContent ? 1 : 0,
            transform: showContent ? 'scale(1)' : 'scale(0.9)',
            transition: 'opacity 500ms var(--ease-out-expo) 100ms, transform 500ms var(--ease-out-expo) 100ms',
          }}
        >
          👻
        </div>

        {/* Search box */}
        <div 
          className="w-full mb-10"
          style={{
            opacity: showContent ? 1 : 0,
            transform: showContent ? 'translateY(0)' : 'translateY(8px)',
            transition: 'opacity 400ms var(--ease-out-expo) 150ms, transform 400ms var(--ease-out-expo) 150ms',
          }}
        >
          <div 
            className="flex items-center h-12 px-5 rounded-full"
            style={{
              background: 'var(--ghost-elevated)',
              border: '1px solid var(--ghost-border)',
            }}
          >
            <Search size={18} className="text-[var(--ghost-text-muted)] mr-3 flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search Google or enter URL"
              className="flex-1 bg-transparent border-none text-sm text-[var(--ghost-text)] placeholder-[var(--ghost-text-muted)]"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Shortcuts grid */}
        <div 
          className="grid grid-cols-4 gap-3 w-full max-w-md"
          style={{
            opacity: showContent ? 1 : 0,
            transform: showContent ? 'translateY(0)' : 'translateY(8px)',
            transition: 'opacity 400ms var(--ease-out-expo) 250ms, transform 400ms var(--ease-out-expo) 250ms',
          }}
        >
          {SHORTCUTS.map((shortcut, i) => (
            <ShortcutItem
              key={shortcut.url}
              shortcut={shortcut}
              index={i}
              showContent={showContent}
              onClick={() => onNavigate(shortcut.url)}
            />
          ))}
        </div>
      </div>

      {/* Bottom section - keyboard hint */}
      <div 
        className="absolute bottom-8 text-[11px] text-[var(--ghost-text-muted)]"
        style={{
          opacity: showContent ? 0.5 : 0,
          transition: 'opacity 400ms var(--ease-out-expo) 400ms',
        }}
      >
        Press <kbd className="px-1.5 py-0.5 rounded bg-[var(--ghost-elevated)] mx-1">Tab</kbd> to navigate
      </div>
    </div>
  );
}

interface ShortcutItemProps {
  shortcut: Shortcut;
  index: number;
  showContent: boolean;
  onClick: () => void;
}

function ShortcutItem({ shortcut, index, showContent, onClick }: ShortcutItemProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <button
      className="flex flex-col items-center gap-2 p-3 rounded-xl"
      style={{
        background: isHovered ? 'var(--ghost-elevated)' : 'transparent',
        opacity: showContent ? 1 : 0,
        transform: showContent 
          ? (isHovered ? 'scale(1.02) translateY(-2px)' : 'scale(1) translateY(0)')
          : 'scale(0.95) translateY(4px)',
        transition: 'opacity 300ms var(--ease-out-expo), transform 150ms var(--ease-out-expo), background 100ms',
        transitionDelay: showContent ? `${300 + index * 40}ms` : '0ms',
      }}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div 
        className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-semibold"
        style={{
          background: 'var(--ghost-card)',
          color: shortcut.color,
          border: '1px solid var(--ghost-border)',
        }}
      >
        {shortcut.letter}
      </div>
      <span className="text-[11px] text-[var(--ghost-text-secondary)]">
        {shortcut.name}
      </span>
    </button>
  );
}

