import { useGrainStore } from '../../stores/useGrainStore';
import { useUIStore } from '../../stores/useUIStore';
import { Ruler } from 'lucide-react';

export default function ScalePanel() {
  const { scaleUnit, pxPerM } = useGrainStore();
  const { setMode } = useUIStore();

  const isCalibrated = pxPerM !== 1.0;

  return (
    <div className="p-4 space-y-4">
      {isCalibrated ? (
        <>
          <div className="p-4 rounded-lg"
            style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)' }}>
            <p className="text-sm font-medium mb-2" style={{ color: '#22c55e' }}>
              Scale Calibrated
            </p>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span style={{ color: '#9ca3af' }}>Scale factor</span>
                <span className="font-mono" style={{ color: '#e4e6eb' }}>
                  {pxPerM.toFixed(2)} px/{scaleUnit}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: '#9ca3af' }}>Unit</span>
                <span className="font-mono" style={{ color: '#e4e6eb' }}>{scaleUnit}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => setMode('scale')}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm"
            style={{ backgroundColor: '#232736', color: '#9ca3af', border: '1px solid #2a2e3a' }}
          >
            <Ruler className="w-4 h-4" />
            Recalibrate Scale
          </button>
        </>
      ) : (
        <>
          <div className="p-4 rounded-lg"
            style={{ backgroundColor: '#1a1d27', border: '1px solid #2a2e3a' }}>
            <p className="text-sm font-medium mb-2" style={{ color: '#e4e6eb' }}>
              No Scale Set
            </p>
            <p className="text-xs leading-relaxed" style={{ color: '#6b7280' }}>
              All measurements are currently in pixels. To convert to real-world units,
              draw a scale bar across a known reference distance in your image.
            </p>
          </div>

          <div className="p-3 rounded-lg space-y-2"
            style={{ backgroundColor: '#1a1d27', border: '1px solid #2a2e3a' }}>
            <p className="text-xs font-medium" style={{ color: '#9ca3af' }}>How to set scale:</p>
            <ol className="text-xs space-y-1 list-decimal list-inside" style={{ color: '#6b7280' }}>
              <li>Click the "Set Scale" button below</li>
              <li>Click and drag across a known distance in the image</li>
              <li>Enter the real-world length and unit</li>
              <li>All measurements will be recalculated</li>
            </ol>
          </div>

          <button
            onClick={() => setMode('scale')}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium"
            style={{ backgroundColor: '#4f8ef7', color: '#fff' }}
          >
            <Ruler className="w-4 h-4" />
            Set Scale Bar
          </button>
        </>
      )}
    </div>
  );
}
