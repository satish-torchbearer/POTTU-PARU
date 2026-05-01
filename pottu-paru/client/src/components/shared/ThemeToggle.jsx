import React from 'react';
import { useTheme } from '../../context/ThemeContext';

const ThemeToggle = ({ compact = false }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      className="theme-toggle-btn"
      id="theme-toggle"
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle Theme"
      style={{
        width: compact ? '36px' : '40px',
        height: compact ? '36px' : '40px',
        borderRadius: '12px',
        border: `1.5px solid ${isDark ? 'rgba(255,255,255,0.15)' : 'var(--border-color)'}`,
        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'var(--bg-card)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        fontSize: compact ? '1rem' : '1.2rem',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
        overflow: 'hidden',
        color: isDark ? '#FFFFFF' : 'var(--text-primary)',
        flexShrink: 0,
      }}
    >
      <div style={{
        position: 'relative',
        width: '20px',
        height: '20px',
        transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
        transform: isDark ? 'rotate(180deg)' : 'rotate(0deg)'
      }}>
        {/* Sun Icon — visible in light mode */}
        <span style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isDark ? 0 : 1,
          transform: isDark ? 'scale(0.5)' : 'scale(1)',
          transition: 'all 0.3s ease',
          filter: 'none',
        }}>
          ☀️
        </span>
        
        {/* Moon Icon — visible in dark mode */}
        <span style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isDark ? 1 : 0,
          transform: isDark ? 'scale(1)' : 'scale(0.5)',
          transition: 'all 0.3s ease',
          filter: 'none',
        }}>
          🌙
        </span>
      </div>

      <style>{`
        .theme-toggle-btn:hover {
          transform: translateY(-2px);
          border-color: var(--color-brand-primary) !important;
          box-shadow: 0 4px 12px rgba(232, 100, 12, 0.2);
        }
        
        .theme-toggle-btn:active {
          transform: scale(0.95);
        }

        /* Ensure toggle is always visible on mobile */
        @media (max-width: 640px) {
          .theme-toggle-btn {
            min-width: 36px !important;
            min-height: 36px !important;
            border-width: 1.5px !important;
            opacity: 1 !important;
            visibility: visible !important;
          }
        }
      `}</style>
    </button>
  );
};

export default ThemeToggle;
