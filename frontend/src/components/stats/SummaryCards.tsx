import { useMemo } from 'react';
import { useGrainStore } from '../../stores/useGrainStore';
import { Hash, Ruler, Circle, TrendingUp } from 'lucide-react';

export default function SummaryCards() {
  const { grains, scaleUnit } = useGrainStore();

  const stats = useMemo(() => {
    if (grains.length === 0) return null;

    const areas = grains.map((g) => g.properties.major_axis_length).sort((a, b) => a - b);
    const n = areas.length;
    const mean = areas.reduce((s, v) => s + v, 0) / n;
    const median = n % 2 === 0 ? (areas[n / 2 - 1] + areas[n / 2]) / 2 : areas[Math.floor(n / 2)];
    const d10 = areas[Math.floor(n * 0.1)];
    const d50 = areas[Math.floor(n * 0.5)];
    const d90 = areas[Math.floor(n * 0.9)];
    const sorting = d90 > 0 && d10 > 0 ? Math.sqrt(d90 / d10) : 0;

    const meanArea = grains.reduce((s, g) => s + g.properties.area, 0) / n;

    return { count: n, mean, median, d10, d50, d90, sorting, meanArea };
  }, [grains]);

  if (!stats) {
    return (
      <div className="p-4 text-center text-sm" style={{ color: '#6b7280' }}>
        No grains detected yet
      </div>
    );
  }

  const unit = scaleUnit === 'px' ? 'px' : scaleUnit;

  const cards = [
    { label: 'Total Grains', value: stats.count.toString(), icon: Hash, color: '#4f8ef7' },
    { label: 'Mean Size', value: `${stats.mean.toFixed(2)} ${unit}`, icon: Ruler, color: '#22c55e' },
    { label: `D50`, value: `${stats.d50.toFixed(2)} ${unit}`, icon: Circle, color: '#f28e2b' },
    { label: `D90`, value: `${stats.d90.toFixed(2)} ${unit}`, icon: TrendingUp, color: '#e15759' },
  ];

  return (
    <div className="p-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {cards.map((card) => (
          <div key={card.label} className="p-3 rounded-lg"
            style={{ backgroundColor: '#1a1d27', border: '1px solid #2a2e3a' }}>
            <div className="flex items-center gap-1.5 mb-1">
              <card.icon className="w-3 h-3" style={{ color: card.color }} />
              <span className="text-xs" style={{ color: '#6b7280' }}>{card.label}</span>
            </div>
            <p className="text-sm font-semibold font-mono" style={{ color: '#e4e6eb' }}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Additional stats */}
      <div className="p-3 rounded-lg space-y-1.5"
        style={{ backgroundColor: '#1a1d27', border: '1px solid #2a2e3a' }}>
        <div className="flex justify-between text-xs">
          <span style={{ color: '#6b7280' }}>D10</span>
          <span className="font-mono" style={{ color: '#e4e6eb' }}>{stats.d10.toFixed(2)} {unit}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span style={{ color: '#6b7280' }}>Median</span>
          <span className="font-mono" style={{ color: '#e4e6eb' }}>{stats.median.toFixed(2)} {unit}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span style={{ color: '#6b7280' }}>Sorting coefficient</span>
          <span className="font-mono" style={{ color: '#e4e6eb' }}>{stats.sorting.toFixed(3)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span style={{ color: '#6b7280' }}>Mean area</span>
          <span className="font-mono" style={{ color: '#e4e6eb' }}>{stats.meanArea.toFixed(2)} {unit === 'px' ? 'px2' : `${unit}2`}</span>
        </div>
      </div>
    </div>
  );
}
