import React from 'react';

interface FloatingCardOverlayProps {
  children: React.ReactNode;
  width?: number;
  zIndex?: number;
}

/**
 * Floating overlay wrapper — same slide-in animation as TaskDetailPanel.
 * Renders children as a fixed panel sliding in from the right.
 */
export function FloatingCardOverlay({ children, width = 880, zIndex = 60 }: FloatingCardOverlayProps) {
  return (
    <>
      <style>{`
        @keyframes floatingCardIn {
          from { transform: translateX(40px); opacity: 0; }
          to   { transform: none; opacity: 1; }
        }
      `}</style>
      <div
        style={{
          position: 'fixed',
          right: 0,
          top: 0,
          height: '100%',
          zIndex,
          width,
          background: '#f4f6fb',
          borderLeft: '1px solid #E2E8F0',
          boxShadow: '-6px 0 40px rgba(0,0,0,.14)',
          display: 'flex',
          flexDirection: 'column',
          animation: 'floatingCardIn .2s ease',
          fontFamily: "'Inter', sans-serif",
        }}
      >
        {children}
      </div>
    </>
  );
}
