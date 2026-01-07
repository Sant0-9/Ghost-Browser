import { useState } from 'react';
import { BookOpen, X, Settings, Sun, Moon, Type, Minus, Plus } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ReaderModeProps {
  content: string;
  title: string;
  onClose: () => void;
}

export function ReaderMode({ content, title, onClose }: ReaderModeProps) {
  const [fontSize, setFontSize] = useState(18);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div 
      className={cn(
        'fixed inset-0 z-50 overflow-y-auto transition-colors',
        isDarkMode ? 'bg-ghost-black text-ghost-text' : 'bg-[#f5f5f0] text-gray-900'
      )}
    >
      {/* Header */}
      <div className={cn(
        'sticky top-0 z-10 backdrop-blur-sm border-b',
        isDarkMode ? 'bg-ghost-black/80 border-ghost-border' : 'bg-[#f5f5f0]/80 border-gray-200'
      )}>
        <div className="max-w-2xl mx-auto flex items-center justify-between px-4 h-12">
          <div className="flex items-center gap-2">
            <BookOpen size={18} className="text-ghost-accent" />
            <span className="text-sm font-medium">Reader Mode</span>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Settings toggle */}
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={cn(
                'p-2 rounded-md transition-colors',
                isDarkMode ? 'hover:bg-ghost-surface' : 'hover:bg-gray-200'
              )}
            >
              <Settings size={16} />
            </button>
            
            {/* Close */}
            <button
              onClick={onClose}
              className={cn(
                'p-2 rounded-md transition-colors',
                isDarkMode ? 'hover:bg-ghost-surface' : 'hover:bg-gray-200'
              )}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Settings panel */}
        {showSettings && (
          <div className={cn(
            'border-b',
            isDarkMode ? 'bg-ghost-surface border-ghost-border' : 'bg-white border-gray-200'
          )}>
            <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-6">
              {/* Theme toggle */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsDarkMode(false)}
                  className={cn(
                    'p-2 rounded-md transition-colors',
                    !isDarkMode ? 'bg-gray-200' : 'hover:bg-ghost-elevated'
                  )}
                >
                  <Sun size={14} />
                </button>
                <button
                  onClick={() => setIsDarkMode(true)}
                  className={cn(
                    'p-2 rounded-md transition-colors',
                    isDarkMode ? 'bg-ghost-elevated' : 'hover:bg-gray-200'
                  )}
                >
                  <Moon size={14} />
                </button>
              </div>

              {/* Font size */}
              <div className="flex items-center gap-2">
                <Type size={14} className="text-ghost-text-muted" />
                <button
                  onClick={() => setFontSize(s => Math.max(14, s - 2))}
                  className={cn(
                    'p-1 rounded',
                    isDarkMode ? 'hover:bg-ghost-elevated' : 'hover:bg-gray-200'
                  )}
                >
                  <Minus size={14} />
                </button>
                <span className="text-sm w-8 text-center">{fontSize}</span>
                <button
                  onClick={() => setFontSize(s => Math.min(28, s + 2))}
                  className={cn(
                    'p-1 rounded',
                    isDarkMode ? 'hover:bg-ghost-elevated' : 'hover:bg-gray-200'
                  )}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <article className="max-w-2xl mx-auto px-4 py-8">
        <h1 
          className="text-3xl font-bold mb-8 leading-tight"
          style={{ fontSize: fontSize + 12 }}
        >
          {title}
        </h1>
        
        <div 
          className={cn(
            'prose prose-lg',
            isDarkMode ? 'prose-invert' : ''
          )}
          style={{ 
            fontSize,
            lineHeight: 1.8,
          }}
          dangerouslySetInnerHTML={{ __html: content }}
        />
      </article>
    </div>
  );
}

