import { useEffect, useRef, useCallback, useState } from 'react';
import { useImageStore } from '../../stores/useImageStore';
import { useGrainStore } from '../../stores/useGrainStore';
import { useUIStore } from '../../stores/useUIStore';
import { useCanvasTransform } from './useCanvasTransform';
import ImageLayer from './ImageLayer';
import GrainOverlay from './GrainOverlay';
import RadiiOverlay from './RadiiOverlay';
import ScaleBarTool from './ScaleBarTool';
import Toolbar from '../layout/Toolbar';
import { addGrain, deleteGrains, mergeGrains } from '../../api/client';

type ClickPoint = { x: number; y: number; label: 'pos' | 'neg' };

export default function GrainCanvas() {
  const { imageId, imageUrl, width, height } = useImageStore();
  const {
    grains, selectedIds, hoveredId, setGrains, selectGrain,
    deselectAll, setHoveredId, addGrain: addGrainToStore,
    pushHistory, undo,
  } = useGrainStore();
  const { mode, showOverlay, showRadii, showMaskOnly, uniformColor, setMode } = useUIStore();

  const {
    transform, containerRef, fitToView, zoomAtPoint,
    zoomIn, zoomOut, pan, screenToImage,
  } = useCanvasTransform(width, height);

  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const isPanning = useRef(false);
  const lastPan = useRef({ x: 0, y: 0 });
  const [loading, setLoading] = useState(false);
  const [addPoints, setAddPoints] = useState<ClickPoint[]>([]);

  // Observe container size
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(([entry]) => {
      setContainerSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [containerRef]);

  // Fit on first render and when container size becomes available
  const hasFitted = useRef(false);
  useEffect(() => {
    if (containerSize.w > 0 && containerSize.h > 0 && !hasFitted.current) {
      hasFitted.current = true;
      fitToView();
    }
  }, [containerSize, fitToView]);

  // Wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const rect = containerRef.current!.getBoundingClientRect();
    zoomAtPoint(e.clientX - rect.left, e.clientY - rect.top, e.deltaY);
  }, [zoomAtPoint, containerRef]);

  // Pan with middle-click or when in pan mode
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (mode === 'scale') return; // handled by ScaleBarTool

    if (e.button === 1 || (e.button === 0 && mode === 'pan')) {
      isPanning.current = true;
      lastPan.current = { x: e.clientX, y: e.clientY };
      e.preventDefault();
    }
  }, [mode]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning.current) {
      pan(e.clientX - lastPan.current.x, e.clientY - lastPan.current.y);
      lastPan.current = { x: e.clientX, y: e.clientY };
    }
  }, [pan]);

  const handleMouseUp = useCallback(() => {
    isPanning.current = false;
  }, []);

  // Clear add points when leaving add mode
  useEffect(() => {
    if (mode !== 'add') setAddPoints([]);
  }, [mode]);

  // Confirm add-mode points: send to backend
  const confirmAddPoints = useCallback(async () => {
    if (!imageId || addPoints.length === 0) return;
    const posPoints = addPoints.filter(p => p.label === 'pos').map(p => [p.x, p.y] as [number, number]);
    const negPoints = addPoints.filter(p => p.label === 'neg').map(p => [p.x, p.y] as [number, number]);
    if (posPoints.length === 0) return;

    setLoading(true);
    pushHistory();
    try {
      const newGrain = await addGrain(imageId, posPoints, negPoints);
      addGrainToStore(newGrain);
    } catch (err) {
      console.error('Failed to add grain:', err);
    }
    setAddPoints([]);
    setLoading(false);
  }, [imageId, addPoints, pushHistory, addGrainToStore]);

  // Click on empty canvas area
  const handleCanvasClick = useCallback(async (e: React.MouseEvent) => {
    if (mode === 'pan' || mode === 'scale') return;
    if (isPanning.current) return;

    const rect = containerRef.current!.getBoundingClientRect();
    const [imgX, imgY] = screenToImage(e.clientX - rect.left, e.clientY - rect.top);

    // Check if within image bounds
    if (imgX < 0 || imgY < 0 || imgX > width || imgY > height) return;

    if (mode === 'add') {
      const label = e.shiftKey ? 'neg' : 'pos';
      setAddPoints(prev => [...prev, { x: imgX, y: imgY, label }]);
    } else if (mode === 'select') {
      deselectAll();
    }
  }, [mode, screenToImage, width, height, deselectAll, containerRef]);

  // Right-click to confirm add points
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    if (mode === 'add' && addPoints.length > 0) {
      confirmAddPoints();
    }
  }, [mode, addPoints, confirmAddPoints]);

  // Handle grain click
  const handleGrainClick = useCallback(async (grainId: number, e: React.MouseEvent) => {
    if (mode === 'select' || mode === 'merge') {
      selectGrain(grainId, e.shiftKey || mode === 'merge');
    } else if (mode === 'delete' && imageId) {
      pushHistory();
      try {
        const result = await deleteGrains(imageId, [grainId]);
        setGrains(result.grains);
      } catch {
        // Failed
      }
    }
  }, [mode, imageId, selectGrain, pushHistory, setGrains]);

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.key.toLowerCase()) {
        case 'v': setMode('select'); break;
        case 'a': setMode('add'); break;
        case 'x': setMode('delete'); break;
        case 'h': setMode('pan'); break;
        case 's': setMode('scale'); break;
        case 'delete':
        case 'd':
          if (selectedIds.size > 0 && imageId) {
            pushHistory();
            deleteGrains(imageId, Array.from(selectedIds)).then((res) => setGrains(res.grains));
          }
          break;
        case 'm':
          if (e.key === 'm' && !e.ctrlKey) {
            if (selectedIds.size >= 2 && imageId) {
              pushHistory();
              mergeGrains(imageId, Array.from(selectedIds)).then((res) => setGrains(res.grains));
            } else {
              setMode('merge');
            }
          }
          break;
        case 'z':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            undo();
          }
          break;
        case 'enter':
          if (mode === 'add' && addPoints.length > 0) {
            confirmAddPoints();
          } else if (mode === 'merge' && selectedIds.size >= 2 && imageId) {
            pushHistory();
            mergeGrains(imageId, Array.from(selectedIds)).then((res) => setGrains(res.grains));
          }
          break;
        case 'escape':
          if (mode === 'add' && addPoints.length > 0) {
            setAddPoints([]);
          } else {
            deselectAll();
            setMode('select');
          }
          break;
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIds, imageId, setMode, pushHistory, undo, deselectAll, setGrains, mode, addPoints, confirmAddPoints]);

  const cursorStyle = mode === 'pan' ? 'grab' : mode === 'add' ? 'crosshair' : mode === 'delete' ? 'pointer' : mode === 'scale' ? 'crosshair' : 'default';

  return (
    <div className="flex flex-col h-full">
      <Toolbar
        zoom={transform.scale}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onFit={fitToView}
      />

      <div
        ref={containerRef}
        className="relative flex-1 overflow-hidden"
        style={{ backgroundColor: '#0a0b0f', cursor: cursorStyle }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onClick={handleCanvasClick}
        onContextMenu={handleContextMenu}
      >
        {imageUrl && !showMaskOnly && (
          <ImageLayer
            imageUrl={imageUrl}
            imageWidth={width}
            imageHeight={height}
            scale={transform.scale}
            offsetX={transform.offsetX}
            offsetY={transform.offsetY}
            canvasWidth={containerSize.w}
            canvasHeight={containerSize.h}
          />
        )}

        <GrainOverlay
          grains={grains}
          selectedIds={selectedIds}
          hoveredId={hoveredId}
          scale={transform.scale}
          offsetX={transform.offsetX}
          offsetY={transform.offsetY}
          visible={showOverlay}
          uniformColor={uniformColor}
          onGrainClick={handleGrainClick}
          onGrainHover={setHoveredId}
        />

        <RadiiOverlay
          grains={grains}
          scale={transform.scale}
          offsetX={transform.offsetX}
          offsetY={transform.offsetY}
          visible={showRadii}
        />

        {/* Add-mode point markers */}
        {mode === 'add' && addPoints.length > 0 && (
          <svg
            style={{
              position: 'absolute', top: 0, left: 0,
              width: '100%', height: '100%',
              pointerEvents: 'none', zIndex: 5,
            }}
          >
            {addPoints.map((pt, i) => {
              const sx = pt.x * transform.scale + transform.offsetX;
              const sy = pt.y * transform.scale + transform.offsetY;
              return (
                <g key={i}>
                  <circle cx={sx} cy={sy} r={6}
                    fill={pt.label === 'pos' ? '#22c55e' : '#ef4444'}
                    stroke="#fff" strokeWidth={2} opacity={0.9} />
                  {pt.label === 'neg' && (
                    <>
                      <line x1={sx - 3} y1={sy} x2={sx + 3} y2={sy} stroke="#fff" strokeWidth={1.5} />
                    </>
                  )}
                  {pt.label === 'pos' && (
                    <>
                      <line x1={sx - 3} y1={sy} x2={sx + 3} y2={sy} stroke="#fff" strokeWidth={1.5} />
                      <line x1={sx} y1={sy - 3} x2={sx} y2={sy + 3} stroke="#fff" strokeWidth={1.5} />
                    </>
                  )}
                </g>
              );
            })}
          </svg>
        )}

        <ScaleBarTool
          active={mode === 'scale'}
          scale={transform.scale}
          offsetX={transform.offsetX}
          offsetY={transform.offsetY}
          screenToImage={screenToImage}
        />

        {/* Loading overlay for add grain */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center"
            style={{ backgroundColor: 'rgba(0,0,0,0.3)' }}>
            <div className="w-8 h-8 border-2 rounded-full animate-spin"
              style={{ borderColor: '#2a2e3a', borderTopColor: '#4f8ef7' }} />
          </div>
        )}

        {/* Mode indicator */}
        <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md text-xs font-medium"
          style={{ backgroundColor: 'rgba(26, 29, 39, 0.9)', color: '#9ca3af', border: '1px solid #2a2e3a' }}>
          {mode.charAt(0).toUpperCase() + mode.slice(1)} mode
          {selectedIds.size > 0 && ` (${selectedIds.size} selected)`}
          {mode === 'add' && addPoints.length > 0 && (
            <span style={{ color: '#4f8ef7' }}>
              {` — ${addPoints.length} pt${addPoints.length > 1 ? 's' : ''} | Right-click or Enter to confirm | Esc to cancel`}
            </span>
          )}
          {mode === 'add' && addPoints.length === 0 && (
            <span style={{ color: '#6b7280' }}>
              {' — Click to place points, Shift+click for negative'}
            </span>
          )}
          {mode === 'merge' && selectedIds.size < 2 && (
            <span style={{ color: '#6b7280' }}>
              {' — Click grains to select, then Enter to merge'}
            </span>
          )}
          {mode === 'merge' && selectedIds.size >= 2 && (
            <span style={{ color: '#4f8ef7' }}>
              {' — Press Enter or M to merge selected grains'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
