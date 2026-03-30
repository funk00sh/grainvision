import { useCallback, useRef, useState } from 'react';

interface Transform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function useCanvasTransform(imageWidth: number, imageHeight: number) {
  const [transform, setTransform] = useState<Transform>({ scale: 1, offsetX: 0, offsetY: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const fitToView = useCallback(() => {
    const container = containerRef.current;
    if (!container || imageWidth === 0 || imageHeight === 0) return;

    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const scale = Math.min(cw / imageWidth, ch / imageHeight) * 0.95;
    const offsetX = (cw - imageWidth * scale) / 2;
    const offsetY = (ch - imageHeight * scale) / 2;
    setTransform({ scale, offsetX, offsetY });
  }, [imageWidth, imageHeight]);

  const zoomAtPoint = useCallback((screenX: number, screenY: number, delta: number) => {
    setTransform((prev) => {
      const factor = delta > 0 ? 0.9 : 1.1;
      const newScale = Math.max(0.05, Math.min(50, prev.scale * factor));
      // Keep the point under cursor stable
      const imgX = (screenX - prev.offsetX) / prev.scale;
      const imgY = (screenY - prev.offsetY) / prev.scale;
      return {
        scale: newScale,
        offsetX: screenX - imgX * newScale,
        offsetY: screenY - imgY * newScale,
      };
    });
  }, []);

  const zoomIn = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cx = container.clientWidth / 2;
    const cy = container.clientHeight / 2;
    zoomAtPoint(cx, cy, -1);
  }, [zoomAtPoint]);

  const zoomOut = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cx = container.clientWidth / 2;
    const cy = container.clientHeight / 2;
    zoomAtPoint(cx, cy, 1);
  }, [zoomAtPoint]);

  const pan = useCallback((dx: number, dy: number) => {
    setTransform((prev) => ({
      ...prev,
      offsetX: prev.offsetX + dx,
      offsetY: prev.offsetY + dy,
    }));
  }, []);

  const screenToImage = useCallback(
    (sx: number, sy: number): [number, number] => {
      return [
        (sx - transform.offsetX) / transform.scale,
        (sy - transform.offsetY) / transform.scale,
      ];
    },
    [transform],
  );

  const imageToScreen = useCallback(
    (ix: number, iy: number): [number, number] => {
      return [
        ix * transform.scale + transform.offsetX,
        iy * transform.scale + transform.offsetY,
      ];
    },
    [transform],
  );

  return {
    transform,
    containerRef,
    fitToView,
    zoomAtPoint,
    zoomIn,
    zoomOut,
    pan,
    screenToImage,
    imageToScreen,
  };
}
