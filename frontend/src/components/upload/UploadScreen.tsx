import { useCallback, useRef, useState } from 'react';
import { Upload, Image as ImageIcon, Settings, ChevronDown, ChevronUp, Play, Camera, Microscope } from 'lucide-react';
import { useImageStore } from '../../stores/useImageStore';
import { uploadImage, startSegmentation, getSegmentationResult } from '../../api/client';
import { subscribeToProgress } from '../../api/sse';
import { useGrainStore } from '../../stores/useGrainStore';
import ProcessingOverlay from './ProcessingOverlay';
import type { ProgressEvent } from '../../types/api';

type SegMethod = 'seg' | 'cellpose';

export default function UploadScreen() {
  const fileRef = useRef<HTMLInputElement>(null);
  const { imageId, imageUrl, fileName, fileSize, setImage, setScreen } = useImageStore();
  const { setGrains } = useGrainStore();

  const [dragOver, setDragOver] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [method, setMethod] = useState<SegMethod>('seg');
  const [minArea, setMinArea] = useState(400);
  const [patchSize, setPatchSize] = useState(2000);
  const [cellposeDiameter, setCellposeDiameter] = useState<number | null>(null);
  const [autoDetectDiameter, setAutoDetectDiameter] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, PNG, or TIFF)');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const res = await uploadImage(file);
      setImage(res.image_id, res.image_url, res.width, res.height, file.name, file.size);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [setImage]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleRunSegmentation = useCallback(async () => {
    if (!imageId) return;
    setProcessing(true);
    setError(null);
    setProgress({ stage: 'starting', current: 0, total: 0, message: 'Starting segmentation...' });
    setScreen('processing');

    try {
      const params: Parameters<typeof startSegmentation>[1] = {
        method,
        min_area: minArea,
      };

      if (method === 'seg') {
        params.patch_size = patchSize;
      } else {
        params.cellpose_diameter = autoDetectDiameter ? null : cellposeDiameter;
      }

      await startSegmentation(imageId, params);

      subscribeToProgress(
        imageId,
        (p) => setProgress(p),
        async () => {
          // Fetch results
          setProgress({ stage: 'loading', current: 0, total: 0, message: 'Loading results...' });
          try {
            const result = await getSegmentationResult(imageId);
            setGrains(result.grains);
            setScreen('workspace');
          } catch {
            setError('Failed to load results');
            setScreen('upload');
          }
          setProcessing(false);
        },
        (err) => {
          setError(err.message);
          setProcessing(false);
          setScreen('upload');
        },
      );
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Segmentation failed to start');
      setProcessing(false);
      setScreen('upload');
    }
  }, [imageId, method, minArea, patchSize, cellposeDiameter, autoDetectDiameter, setGrains, setScreen]);

  if (processing && progress) {
    return <ProcessingOverlay progress={progress} imageUrl={imageUrl} method={method} />;
  }

  return (
    <div className="flex items-center justify-center h-full" style={{ backgroundColor: '#0f1117' }}>
      <div className="max-w-lg w-full mx-4">
        {/* Upload zone */}
        <div
          className="rounded-xl p-8 text-center cursor-pointer transition-all"
          style={{
            border: `2px dashed ${dragOver ? '#4f8ef7' : '#2a2e3a'}`,
            backgroundColor: dragOver ? 'rgba(79, 142, 247, 0.05)' : '#1a1d27',
          }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/tiff"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />

          {!imageId ? (
            <>
              <Upload className="w-12 h-12 mx-auto mb-4" style={{ color: '#4f8ef7' }} />
              <p className="text-base font-medium mb-2" style={{ color: '#e4e6eb' }}>
                Drop a grain image here or click to browse
              </p>
              <p className="text-sm mb-4" style={{ color: '#6b7280' }}>
                Supports JPG, PNG, and TIFF images
              </p>
              <div className="flex items-center justify-center gap-2">
                {['JPG', 'PNG', 'TIFF'].map((fmt) => (
                  <span key={fmt} className="text-xs px-2 py-0.5 rounded"
                    style={{ backgroundColor: '#232736', color: '#9ca3af', border: '1px solid #2a2e3a' }}>
                    {fmt}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0"
                style={{ border: '1px solid #2a2e3a' }}>
                <img src={imageUrl || ''} alt="Preview" className="w-full h-full object-cover" />
              </div>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4" style={{ color: '#4f8ef7' }} />
                  <span className="text-sm font-medium" style={{ color: '#e4e6eb' }}>{fileName}</span>
                </div>
                <p className="text-xs mt-1" style={{ color: '#6b7280' }}>
                  {(fileSize / 1024 / 1024).toFixed(2)} MB &middot; {useImageStore.getState().width} x {useImageStore.getState().height} px
                </p>
                <p className="text-xs mt-1" style={{ color: '#4f8ef7' }}>
                  Click to change image
                </p>
              </div>
            </div>
          )}
        </div>

        {uploading && (
          <div className="mt-4 text-center">
            <div className="inline-block w-5 h-5 border-2 rounded-full animate-spin"
              style={{ borderColor: '#2a2e3a', borderTopColor: '#4f8ef7' }} />
            <p className="text-xs mt-2" style={{ color: '#9ca3af' }}>Uploading...</p>
          </div>
        )}

        {/* Method selector - shown after upload */}
        {imageId && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {/* Color Photographs */}
            <button
              onClick={() => setMethod('seg')}
              className="p-4 rounded-xl text-left transition-all"
              style={{
                backgroundColor: method === 'seg' ? 'rgba(79, 142, 247, 0.1)' : '#1a1d27',
                border: `2px solid ${method === 'seg' ? '#4f8ef7' : '#2a2e3a'}`,
              }}
            >
              <Camera className="w-6 h-6 mb-2" style={{ color: method === 'seg' ? '#4f8ef7' : '#6b7280' }} />
              <p className="text-sm font-medium" style={{ color: method === 'seg' ? '#e4e6eb' : '#9ca3af' }}>
                Color Photographs
              </p>
              <p className="text-xs mt-1" style={{ color: '#6b7280' }}>
                Segment Every Grain + SAM
              </p>
            </button>

            {/* Grayscale CT */}
            <button
              onClick={() => setMethod('cellpose')}
              className="p-4 rounded-xl text-left transition-all"
              style={{
                backgroundColor: method === 'cellpose' ? 'rgba(79, 142, 247, 0.1)' : '#1a1d27',
                border: `2px solid ${method === 'cellpose' ? '#4f8ef7' : '#2a2e3a'}`,
              }}
            >
              <Microscope className="w-6 h-6 mb-2" style={{ color: method === 'cellpose' ? '#4f8ef7' : '#6b7280' }} />
              <p className="text-sm font-medium" style={{ color: method === 'cellpose' ? '#e4e6eb' : '#9ca3af' }}>
                Grayscale CT
              </p>
              <p className="text-xs mt-1" style={{ color: '#6b7280' }}>
                Cellpose segmentation
              </p>
            </button>
          </div>
        )}

        {/* Advanced settings */}
        {imageId && (
          <div className="mt-4">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-sm w-full px-4 py-2 rounded-lg transition-colors"
              style={{ color: '#9ca3af', backgroundColor: '#1a1d27', border: '1px solid #2a2e3a' }}
            >
              <Settings className="w-4 h-4" />
              Advanced Settings
              {showAdvanced ? <ChevronUp className="w-4 h-4 ml-auto" /> : <ChevronDown className="w-4 h-4 ml-auto" />}
            </button>

            {showAdvanced && (
              <div className="mt-2 p-4 rounded-lg space-y-4"
                style={{ backgroundColor: '#1a1d27', border: '1px solid #2a2e3a' }}>
                {/* Common: Min Area */}
                <div>
                  <label className="text-xs block mb-1.5" style={{ color: '#9ca3af' }}>
                    Minimum Grain Area (pixels)
                  </label>
                  <input
                    type="number"
                    value={minArea}
                    onChange={(e) => setMinArea(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-md text-sm"
                    style={{ backgroundColor: '#232736', border: '1px solid #2a2e3a', color: '#e4e6eb' }}
                    min={10}
                    max={5000}
                  />
                  <p className="text-xs mt-1" style={{ color: '#6b7280' }}>
                    Grains smaller than this area will be discarded
                  </p>
                </div>

                {/* SEG-specific: Patch Size */}
                {method === 'seg' && (
                  <div>
                    <label className="text-xs block mb-1.5" style={{ color: '#9ca3af' }}>
                      Patch Size (pixels)
                    </label>
                    <input
                      type="number"
                      value={patchSize}
                      onChange={(e) => setPatchSize(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-md text-sm"
                      style={{ backgroundColor: '#232736', border: '1px solid #2a2e3a', color: '#e4e6eb' }}
                      min={500}
                      max={4000}
                      step={100}
                    />
                    <p className="text-xs mt-1" style={{ color: '#6b7280' }}>
                      Size of image patches for processing (larger = more memory)
                    </p>
                  </div>
                )}

                {/* Cellpose-specific: Diameter */}
                {method === 'cellpose' && (
                  <div>
                    <label className="text-xs block mb-1.5" style={{ color: '#9ca3af' }}>
                      Grain Diameter (pixels)
                    </label>
                    <div className="flex items-center gap-3 mb-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoDetectDiameter}
                          onChange={(e) => setAutoDetectDiameter(e.target.checked)}
                          className="rounded"
                          style={{ accentColor: '#4f8ef7' }}
                        />
                        <span className="text-xs" style={{ color: '#9ca3af' }}>Auto-detect</span>
                      </label>
                    </div>
                    {!autoDetectDiameter && (
                      <input
                        type="number"
                        value={cellposeDiameter ?? 30}
                        onChange={(e) => setCellposeDiameter(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-md text-sm"
                        style={{ backgroundColor: '#232736', border: '1px solid #2a2e3a', color: '#e4e6eb' }}
                        min={5}
                        max={500}
                      />
                    )}
                    <p className="text-xs mt-1" style={{ color: '#6b7280' }}>
                      {autoDetectDiameter
                        ? 'Cellpose will auto-detect the average grain diameter'
                        : 'Approximate average grain diameter in pixels'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Run button */}
        {imageId && (
          <button
            onClick={handleRunSegmentation}
            disabled={processing}
            className="w-full mt-4 flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-all"
            style={{
              backgroundColor: '#4f8ef7',
              color: '#fff',
              opacity: processing ? 0.6 : 1,
            }}
          >
            <Play className="w-4 h-4" />
            Run Segmentation
          </button>
        )}

        {/* Error */}
        {error && (
          <div className="mt-4 px-4 py-3 rounded-lg text-sm"
            style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444' }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
