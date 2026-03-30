import { memo } from 'react';
import type { Grain } from '../../types/grain';

interface Props {
  grains: Grain[];
  scale: number;
  offsetX: number;
  offsetY: number;
  visible: boolean;
}

/**
 * Cast a ray from origin (ox,oy) in direction (dx,dy) and find the nearest
 * intersection with the polygon boundary.
 */
function rayPolyIntersect(
  ox: number, oy: number, dx: number, dy: number,
  coords: [number, number][],
): [number, number] | null {
  let bestT = Infinity;
  let bestPt: [number, number] | null = null;

  for (let i = 0; i < coords.length - 1; i++) {
    const [ax, ay] = coords[i];
    const [bx, by] = coords[i + 1];

    const ex = bx - ax;
    const ey = by - ay;

    const denom = dx * ey - dy * ex;
    if (Math.abs(denom) < 1e-10) continue;

    const t = ((ax - ox) * ey - (ay - oy) * ex) / denom;
    const u = ((ax - ox) * dy - (ay - oy) * dx) / denom;

    if (t > 0.001 && u >= 0 && u <= 1 && t < bestT) {
      bestT = t;
      bestPt = [ox + dx * t, oy + dy * t];
    }
  }

  return bestPt;
}

function RadiiOverlay({ grains, scale, offsetX, offsetY, visible }: Props) {
  if (!visible || grains.length === 0) return null;

  return (
    <svg
      className="absolute inset-0"
      style={{ pointerEvents: 'none', overflow: 'visible' }}
      width="100%"
      height="100%"
    >
      <g transform={`translate(${offsetX}, ${offsetY}) scale(${scale})`}>
        {grains.map((grain) => {
          const { centroid_x: cx, centroid_y: cy, orientation } = grain.properties;
          const coords = grain.coordinates;
          if (!coords || coords.length < 3) return null;

          // Major axis: one half-line from centroid to boundary
          const majDx = Math.cos(orientation);
          const majDy = Math.sin(orientation);
          const majPt = rayPolyIntersect(cx, cy, majDx, majDy, coords);

          // Minor axis: one half-line from centroid to boundary (perpendicular)
          const minDx = -majDy;
          const minDy = majDx;
          const minPt = rayPolyIntersect(cx, cy, minDx, minDy, coords);

          const strokeW = 1 / scale;
          const dotR = 2.5 / scale;

          return (
            <g key={grain.id}>
              {/* Major axis half-line: centroid to boundary */}
              {majPt && (
                <line
                  x1={cx} y1={cy} x2={majPt[0]} y2={majPt[1]}
                  stroke="#111" strokeWidth={strokeW} opacity={0.85}
                />
              )}
              {/* Minor axis half-line: centroid to boundary */}
              {minPt && (
                <line
                  x1={cx} y1={cy} x2={minPt[0]} y2={minPt[1]}
                  stroke="#111" strokeWidth={strokeW} opacity={0.85}
                />
              )}
              {/* Boundary endpoint dots */}
              {majPt && <circle cx={majPt[0]} cy={majPt[1]} r={dotR} fill="#111" opacity={0.9} />}
              {minPt && <circle cx={minPt[0]} cy={minPt[1]} r={dotR} fill="#111" opacity={0.9} />}
              {/* Centroid dot */}
              <circle cx={cx} cy={cy} r={dotR} fill="#111" opacity={0.9} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

export default memo(RadiiOverlay);
