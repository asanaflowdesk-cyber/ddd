import { createContext, useContext, useState } from 'react';

// Default = 1/3 of the current viewport, clamped to [420, 720]
const DEFAULT_WIDTH = Math.max(
  420,
  Math.min(720, Math.round((typeof window !== 'undefined' ? window.innerWidth : 1440) / 3)),
);

export const MIN_PANEL = 380;
export const MAX_PANEL = 900;

interface PanelWidthCtx {
  panelWidth: number;
  setPanelWidth: (w: number) => void;
}

const PanelWidthContext = createContext<PanelWidthCtx>({
  panelWidth: DEFAULT_WIDTH,
  setPanelWidth: () => {},
});

export function PanelWidthProvider({ children }: { children: React.ReactNode }) {
  const [panelWidth, setPanelWidth] = useState(DEFAULT_WIDTH);
  return (
    <PanelWidthContext.Provider value={{ panelWidth, setPanelWidth }}>
      {children}
    </PanelWidthContext.Provider>
  );
}

export function usePanelWidth() {
  return useContext(PanelWidthContext);
}
