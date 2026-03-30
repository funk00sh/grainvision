import { useState, useRef, useEffect } from 'react';
import {
  MousePointer2, Plus, Trash2, Merge, Ruler, Move, Undo2, Eye, EyeOff,
  ZoomIn, ZoomOut, Maximize, Spline, Layers, Palette,
} from 'lucide-react';
import { useUIStore } from '../../stores/useUIStore';
import { useGrainStore } from '../../stores/useGrainStore';
import type { InteractionMode } from '../../types/grain';

const MODES: { mode: InteractionMode; icon: React.ElementType; label: string; shortcut: string }[] = [
  { mode: 'select', icon: MousePointer2, label: 'Select', shortcut: 'V' },
  { mode: 'add', icon: Plus, label: 'Add Grain', shortcut: 'A' },
  { mode: 'delete', icon: Trash2, label: 'Delete Grain', shortcut: 'X' },
  { mode: 'merge', icon: Merge, label: 'Merge Grains', shortcut: 'M' },
  { mode: 'scale', icon: Ruler, label: 'Scale Bar', shortcut: 'S' },
  { mode: 'pan', icon: Move, label: 'Pan', shortcut: 'H' },
];

const PRESET_COLORS = [
  null,       // multi-color (palette default)
  '#ef4444',  // red
  '#f97316',  // orange
  '#eab308',  // yellow
  '#22c55e',  // green
  '#06b6d4',  // cyan
  '#3b82f6',  // blue
  '#8b5cf6',  // violet
  '#ec4899',  // pink
  '#ffffff',  // white
];

interface ToolbarProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
}

export default function Toolbar({ zoom, onZoomIn, onZoomOut, onFit }: ToolbarProps) {
  const {
    mode, setMode,
    showOverlay, toggleOverlay,
    showRadii, toggleRadii,
    showMaskOnly, toggleMaskOnly,
    uniformColor, setUniformColor,
  } = useUIStore();
  const { undo, history, grains } = useGrainStore();

  const [showColorPicker, setShowColorPicker] = useState(false);
  const colorPickerRef = useRef<HTMLDivElement>(null);

  // Close color picker on click outside
  useEffect(() => {
    if (!showColorPicker) return;
    function onClick(e: MouseEvent) {
      if (colorPickerRef.current && !colorPickerRef.current.contains(e.target as Node)) {
        setShowColorPicker(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [showColorPicker]);

  return (
    <div className="flex items-center justify-between px-3 py-1.5 border-b"
      style={{ backgroundColor: '#13151d', borderColor: '#2a2e3a' }}>
      {/* Mode buttons */}
      <div className="flex items-center gap-0.5">
        {MODES.map(({ mode: m, icon: Icon, label, shortcut }) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-all"
            style={{
              backgroundColor: mode === m ? '#4f8ef7' : 'transparent',
              color: mode === m ? '#fff' : '#9ca3af',
            }}
            title={`${label} (${shortcut})`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        {/* Grain count */}
        <span className="text-xs font-mono px-2 py-1 rounded"
          style={{ backgroundColor: '#1a1d27', color: '#9ca3af', border: '1px solid #2a2e3a' }}>
          {grains.length} grains
        </span>

        {/* Undo */}
        <button
          onClick={undo}
          disabled={history.length === 0}
          className="p-1.5 rounded-md transition-colors disabled:opacity-30"
          style={{ color: '#9ca3af' }}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-4 h-4" />
        </button>

        {/* Toggle overlay */}
        <button
          onClick={toggleOverlay}
          className="p-1.5 rounded-md transition-colors"
          style={{ color: showOverlay ? '#4f8ef7' : '#9ca3af' }}
          title="Toggle grain overlay"
        >
          {showOverlay ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        </button>

        {/* Toggle mask only */}
        <button
          onClick={toggleMaskOnly}
          className="p-1.5 rounded-md transition-colors"
          style={{ color: showMaskOnly ? '#4f8ef7' : '#9ca3af' }}
          title="Mask only (hide image)"
        >
          <Layers className="w-4 h-4" />
        </button>

        {/* Toggle radii */}
        <button
          onClick={toggleRadii}
          className="p-1.5 rounded-md transition-colors"
          style={{ color: showRadii ? '#4f8ef7' : '#9ca3af' }}
          title="Toggle centroid radii"
        >
          <Spline className="w-4 h-4" />
        </button>

        {/* Color picker */}
        <div className="relative" ref={colorPickerRef}>
          <button
            onClick={() => setShowColorPicker(!showColorPicker)}
            className="p-1.5 rounded-md transition-colors flex items-center gap-1"
            style={{ color: uniformColor ? uniformColor : '#9ca3af' }}
            title="Mask color"
          >
            <Palette className="w-4 h-4" />
            {uniformColor && (
              <div
                className="w-2.5 h-2.5 rounded-full border"
                style={{ backgroundColor: uniformColor, borderColor: '#2a2e3a' }}
              />
            )}
          </button>

          {showColorPicker && (
            <div
              className="absolute top-full right-0 mt-1.5 p-2 rounded-lg z-50"
              style={{ backgroundColor: '#1a1d27', border: '1px solid #2a2e3a', minWidth: '140px' }}
            >
              <p className="text-xs mb-2" style={{ color: '#9ca3af' }}>Mask Color</p>
              <div className="grid grid-cols-5 gap-1.5">
                {PRESET_COLORS.map((color, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setUniformColor(color);
                      setShowColorPicker(false);
                    }}
                    className="w-6 h-6 rounded-full transition-transform hover:scale-110 flex items-center justify-center"
                    style={{
                      backgroundColor: color ?? '#1a1d27',
                      border: `2px solid ${(uniformColor === color || (color === null && uniformColor === null)) ? '#4f8ef7' : '#2a2e3a'}`,
                      ...(color === null ? {
                        background: 'conic-gradient(#4e79a7, #f28e2b, #e15759, #76b7b2, #59a14f, #edc948, #4e79a7)',
                      } : {}),
                    }}
                    title={color === null ? 'Multi-color (default)' : color}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="w-px h-5 mx-1" style={{ backgroundColor: '#2a2e3a' }} />

        {/* Zoom controls */}
        <button onClick={onZoomOut} className="p-1.5 rounded-md" style={{ color: '#9ca3af' }} title="Zoom out (-)">
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-xs font-mono min-w-[3rem] text-center" style={{ color: '#9ca3af' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button onClick={onZoomIn} className="p-1.5 rounded-md" style={{ color: '#9ca3af' }} title="Zoom in (+)">
          <ZoomIn className="w-4 h-4" />
        </button>
        <button onClick={onFit} className="p-1.5 rounded-md" style={{ color: '#9ca3af' }} title="Fit to view (0)">
          <Maximize className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
