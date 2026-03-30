import { useState, useCallback, useRef } from 'react';
import { setScale as setScaleApi } from '../../api/client';
import { useImageStore } from '../../stores/useImageStore';
import { useGrainStore } from '../../stores/useGrainStore';

interface ScaleBarLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface Props {
  active: boolean;
  scale: number;
  offsetX: number;
  offsetY: number;
  screenToImage: (sx: number, sy: number) => [number, number];
}

export default function ScaleBarTool({ active, scale, offsetX, offsetY, screenToImage }: Props) {
  const [line, setLine] = useState<ScaleBarLine | null>(null);
  const drawingRef = useRef(false);
  const startRef = useRef<{ ix: number; iy: number } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [realLength, setRealLength] = useState('');
  const [unit, setUnit] = useState('mm');
  const [saving, setSaving] = useState(false);

  const imageId = useImageStore((s) => s.imageId);
  const { setGrains, setScale: setStoreScale } = useGrainStore();

  const pixelLength = line
    ? Math.sqrt((line.x2 - line.x1) ** 2 + (line.y2 - line.y1) ** 2)
    : 0;

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!active) return;
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const [ix, iy] = screenToImage(e.clientX - rect.left, e.clientY - rect.top);
    startRef.current = { ix, iy };
    setLine({ x1: ix, y1: iy, x2: ix, y2: iy });
    drawingRef.current = true;
  }, [active, screenToImage]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!drawingRef.current || !startRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const [ix, iy] = screenToImage(e.clientX - rect.left, e.clientY - rect.top);
    setLine({ x1: startRef.current.ix, y1: startRef.current.iy, x2: ix, y2: iy });
  }, [screenToImage]);

  const handleMouseUp = useCallback(() => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    // Check pixel length from refs directly
    if (startRef.current && line) {
      const len = Math.sqrt((line.x2 - line.x1) ** 2 + (line.y2 - line.y1) ** 2);
      if (len > 5) {
        setShowModal(true);
      } else {
        setLine(null);
        startRef.current = null;
      }
    }
  }, [line]);

  const handleApply = useCallback(async () => {
    if (!imageId || !realLength || !line) return;
    setSaving(true);
    try {
      const res = await setScaleApi(imageId, pixelLength, parseFloat(realLength), unit);
      setGrains(res.grains);
      setStoreScale(res.px_per_unit, unit);
      setShowModal(false);
      setLine(null);
      startRef.current = null;
    } catch {
      // handle error
    }
    setSaving(false);
  }, [imageId, realLength, unit, pixelLength, line, setGrains, setStoreScale]);

  return (
    <>
      {/* Scale bar line SVG - always rendered with proper dimensions */}
      {line && (
        <svg
          className="absolute inset-0"
          width="100%"
          height="100%"
          style={{ pointerEvents: 'none', overflow: 'visible' }}
        >
          <g transform={`translate(${offsetX}, ${offsetY}) scale(${scale})`}>
            <line
              x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}
              stroke="#ef4444" strokeWidth={2 / scale}
              strokeDasharray={`${4 / scale} ${4 / scale}`}
            />
            <circle cx={line.x1} cy={line.y1} r={4 / scale} fill="#ef4444" />
            <circle cx={line.x2} cy={line.y2} r={4 / scale} fill="#ef4444" />
            {/* Length label */}
            {pixelLength > 10 && (
              <text
                x={(line.x1 + line.x2) / 2}
                y={(line.y1 + line.y2) / 2 - 8 / scale}
                fill="#ef4444"
                fontSize={12 / scale}
                textAnchor="middle"
                fontFamily="monospace"
              >
                {pixelLength.toFixed(1)} px
              </text>
            )}
          </g>
        </svg>
      )}

      {/* Interaction overlay for scale bar drawing */}
      {active && (
        <div
          className="absolute inset-0"
          style={{ cursor: 'crosshair', zIndex: 10 }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        />
      )}

      {/* Modal */}
      {showModal && (
        <div className="absolute inset-0 flex items-center justify-center z-50"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
          <div className="p-6 rounded-xl w-80"
            style={{ backgroundColor: '#1a1d27', border: '1px solid #2a2e3a' }}>
            <h3 className="text-sm font-semibold mb-4" style={{ color: '#e4e6eb' }}>
              Set Scale Bar
            </h3>
            <p className="text-xs mb-3" style={{ color: '#9ca3af' }}>
              Scale bar length: <span className="font-mono">{pixelLength.toFixed(1)} px</span>
            </p>
            <div className="flex gap-2 mb-4">
              <input
                type="number"
                value={realLength}
                onChange={(e) => setRealLength(e.target.value)}
                placeholder="Length"
                className="flex-1 px-3 py-1.5 rounded-md text-sm"
                style={{ backgroundColor: '#232736', border: '1px solid #2a2e3a', color: '#e4e6eb' }}
                autoFocus
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="px-3 py-1.5 rounded-md text-sm"
                style={{ backgroundColor: '#232736', border: '1px solid #2a2e3a', color: '#e4e6eb' }}
              >
                <option value="mm">mm</option>
                <option value="um">um</option>
                <option value="cm">cm</option>
                <option value="m">m</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { setShowModal(false); setLine(null); startRef.current = null; }}
                className="flex-1 px-3 py-1.5 rounded-md text-sm"
                style={{ backgroundColor: '#232736', color: '#9ca3af', border: '1px solid #2a2e3a' }}
              >
                Cancel
              </button>
              <button
                onClick={handleApply}
                disabled={!realLength || saving}
                className="flex-1 px-3 py-1.5 rounded-md text-sm font-medium disabled:opacity-50"
                style={{ backgroundColor: '#4f8ef7', color: '#fff' }}
              >
                {saving ? 'Applying...' : 'Apply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
