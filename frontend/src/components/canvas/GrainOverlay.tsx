import { memo } from 'react';
import { coordsToSvgPoints } from '../../lib/polygon';
import { getGrainColor, getGrainFillColor } from '../../lib/colors';
import type { Grain } from '../../types/grain';

function hexToRgba(hex: string, opacity: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

interface Props {
  grains: Grain[];
  selectedIds: Set<number>;
  hoveredId: number | null;
  scale: number;
  offsetX: number;
  offsetY: number;
  visible: boolean;
  uniformColor: string | null;
  onGrainClick: (id: number, e: React.MouseEvent) => void;
  onGrainHover: (id: number | null) => void;
}

function GrainOverlay({
  grains, selectedIds, hoveredId, scale, offsetX, offsetY,
  visible, uniformColor, onGrainClick, onGrainHover,
}: Props) {
  if (!visible) return null;

  return (
    <svg
      className="absolute inset-0"
      style={{
        pointerEvents: 'none',
        overflow: 'visible',
      }}
      width="100%"
      height="100%"
    >
      <g transform={`translate(${offsetX}, ${offsetY}) scale(${scale})`}>
        {grains.map((grain) => {
          const isSelected = selectedIds.has(grain.id);
          const isHovered = hoveredId === grain.id;

          const fillOpacity = isSelected ? 0.55 : isHovered ? 0.5 : 0.35;
          const fill = uniformColor
            ? hexToRgba(uniformColor, fillOpacity)
            : getGrainFillColor(grain.id, fillOpacity);

          const stroke = isSelected
            ? '#facc15'
            : isHovered
              ? '#fff'
              : uniformColor ?? getGrainColor(grain.id);

          return (
            <polygon
              key={grain.id}
              points={coordsToSvgPoints(grain.coordinates)}
              fill={fill}
              stroke={stroke}
              strokeWidth={isSelected ? 2 / scale : isHovered ? 1.5 / scale : 0.8 / scale}
              style={{ pointerEvents: 'all', cursor: 'pointer' }}
              onClick={(e) => { e.stopPropagation(); onGrainClick(grain.id, e); }}
              onMouseEnter={() => onGrainHover(grain.id)}
              onMouseLeave={() => onGrainHover(null)}
            />
          );
        })}
      </g>
    </svg>
  );
}

export default memo(GrainOverlay);
