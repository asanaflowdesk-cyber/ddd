import { useRef, useCallback, useState } from 'react';

/**
 * Attach to a drag-handle element to make the panel resizable.
 * Pass panelWidth + setPanelWidth from PanelWidthContext so the
 * width is shared across pages.
 *
 * Usage:
 *   const { panelWidth, setPanelWidth } = usePanelWidth();
 *   const { onDragStart, isDragging } = useResizablePanel(panelWidth, setPanelWidth);
 */
export function useResizablePanel(
  panelWidth: number,
  setPanelWidth: (w: number) => void,
  min = 320,
  max = 960,
) {
  const draggingRef = useRef(false);
  const startXRef   = useRef(0);
  const startWRef   = useRef(panelWidth);
  const [isDragging, setIsDragging] = useState(false);

  const onDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    draggingRef.current = true;
    setIsDragging(true);
    startXRef.current = e.clientX;
    startWRef.current = panelWidth;       // capture width at drag-start

    const onMove = (mv: MouseEvent) => {
      if (!draggingRef.current) return;
      const delta = startXRef.current - mv.clientX; // left → wider
      setPanelWidth(Math.max(min, Math.min(max, startWRef.current + delta)));
    };
    const onUp = () => {
      draggingRef.current = false;
      setIsDragging(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [panelWidth, setPanelWidth, min, max]);

  return { onDragStart, isDragging };
}
