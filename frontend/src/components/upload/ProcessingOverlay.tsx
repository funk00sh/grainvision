import { Loader2, Check, Brain, Cpu, BarChart3, Sparkles, Microscope } from 'lucide-react';
import type { ProgressEvent } from '../../types/api';

type Stage = { key: string; label: string; icon: React.ElementType };

const SEG_STAGES: Stage[] = [
  { key: 'starting', label: 'Preparing', icon: Loader2 },
  { key: 'unet', label: 'Running U-Net first pass', icon: Brain },
  { key: 'segmenting', label: 'Segmenting grains (SAM)', icon: Cpu },
  { key: 'measuring', label: 'Measuring grain properties', icon: BarChart3 },
  { key: 'finalizing', label: 'Preparing interactive editor', icon: Sparkles },
  { key: 'loading', label: 'Loading results', icon: Loader2 },
];

const CELLPOSE_STAGES: Stage[] = [
  { key: 'starting', label: 'Preparing', icon: Loader2 },
  { key: 'loading_model', label: 'Loading Cellpose model', icon: Microscope },
  { key: 'cellpose', label: 'Running Cellpose segmentation', icon: Cpu },
  { key: 'converting', label: 'Converting masks to grains', icon: Brain },
  { key: 'measuring', label: 'Measuring grain properties', icon: BarChart3 },
  { key: 'finalizing', label: 'Preparing interactive editor', icon: Sparkles },
  { key: 'loading', label: 'Loading results', icon: Loader2 },
];

interface Props {
  progress: ProgressEvent;
  imageUrl: string | null;
  method?: 'seg' | 'cellpose';
}

export default function ProcessingOverlay({ progress, imageUrl, method = 'seg' }: Props) {
  const STAGES = method === 'cellpose' ? CELLPOSE_STAGES : SEG_STAGES;
  const currentIdx = STAGES.findIndex((s) => s.key === progress.stage);
  const resolvedIdx = currentIdx >= 0 ? currentIdx : 0;

  return (
    <div className="relative flex items-center justify-center h-full w-full"
      style={{ backgroundColor: '#0f1117' }}>
      {/* Blurred background image */}
      {imageUrl && (
        <div className="absolute inset-0 overflow-hidden opacity-10">
          <img src={imageUrl} alt="" className="w-full h-full object-cover blur-xl" />
        </div>
      )}

      <div className="relative z-10 max-w-md w-full mx-4 p-8 rounded-2xl"
        style={{ backgroundColor: 'rgba(26, 29, 39, 0.95)', border: '1px solid #2a2e3a' }}>
        <h2 className="text-xl font-semibold text-center mb-2" style={{ color: '#e4e6eb' }}>
          Processing Image
        </h2>
        <p className="text-xs text-center mb-6" style={{ color: '#6b7280' }}>
          {method === 'cellpose' ? 'Cellpose — Grayscale CT' : 'Segment Every Grain + SAM'}
        </p>

        {/* Progress stages */}
        <div className="space-y-3">
          {STAGES.map((stage, idx) => {
            const isComplete = idx < resolvedIdx;
            const isCurrent = idx === resolvedIdx;
            const Icon = stage.icon;

            return (
              <div key={stage.key} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{
                    backgroundColor: isComplete ? 'rgba(34, 197, 94, 0.15)' :
                      isCurrent ? 'rgba(79, 142, 247, 0.15)' : '#232736',
                    border: `1px solid ${isComplete ? 'rgba(34, 197, 94, 0.3)' :
                      isCurrent ? 'rgba(79, 142, 247, 0.3)' : '#2a2e3a'}`,
                  }}>
                  {isComplete ? (
                    <Check className="w-4 h-4" style={{ color: '#22c55e' }} />
                  ) : (
                    <Icon className={`w-4 h-4 ${isCurrent ? 'animate-spin' : ''}`}
                      style={{ color: isCurrent ? '#4f8ef7' : '#6b7280' }} />
                  )}
                </div>
                <span className="text-sm" style={{
                  color: isComplete ? '#22c55e' : isCurrent ? '#e4e6eb' : '#6b7280',
                }}>
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Progress bar for measuring stage */}
        {progress.stage === 'measuring' && progress.total > 0 && (
          <div className="mt-6">
            <div className="flex justify-between text-xs mb-1.5" style={{ color: '#9ca3af' }}>
              <span>Measuring grains</span>
              <span className="font-mono">{progress.current}/{progress.total}</span>
            </div>
            <div className="w-full h-1.5 rounded-full" style={{ backgroundColor: '#232736' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${(progress.current / progress.total) * 100}%`,
                  backgroundColor: '#4f8ef7',
                }}
              />
            </div>
          </div>
        )}

        {/* Status message */}
        <p className="text-xs text-center mt-6" style={{ color: '#6b7280' }}>
          {progress.message}
        </p>
      </div>
    </div>
  );
}
