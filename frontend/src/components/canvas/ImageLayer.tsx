import { useEffect, useRef, useCallback, useState, memo } from 'react';

interface Props {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  canvasWidth: number;
  canvasHeight: number;
}

function ImageLayer({ imageUrl, imageWidth, imageHeight, scale, offsetX, offsetY, canvasWidth, canvasHeight }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Load image when URL changes
  useEffect(() => {
    setImgLoaded(false);
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.onerror = (e) => {
      console.error('Failed to load image:', imageUrl, e);
    };
    img.src = imageUrl;

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [imageUrl]);

  // Draw whenever anything changes
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;
    if (canvasWidth <= 0 || canvasHeight <= 0) return;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      img,
      0, 0, img.naturalWidth, img.naturalHeight,
      offsetX, offsetY, imageWidth * scale, imageHeight * scale,
    );
  }, [imgLoaded, imageWidth, imageHeight, scale, offsetX, offsetY, canvasWidth, canvasHeight]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0"
      style={{ pointerEvents: 'none' }}
    />
  );
}

export default memo(ImageLayer);
