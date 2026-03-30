import { useMemo, useState } from 'react';
import { Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Line, ComposedChart } from 'recharts';
import { useGrainStore } from '../../stores/useGrainStore';

export default function Histogram() {
  const { grains, scaleUnit } = useGrainStore();
  const [property, setProperty] = useState<'major_axis_length' | 'minor_axis_length' | 'area'>('major_axis_length');
  const [bins, setBins] = useState(20);

  const data = useMemo(() => {
    if (grains.length === 0) return [];
    const values = grains.map((g) => g.properties[property]).filter((v) => v > 0);
    if (values.length === 0) return [];

    const min = Math.min(...values);
    const max = Math.max(...values);
    const binWidth = (max - min) / bins || 1;

    const histogram: { label: string; count: number; cumulative: number }[] = [];
    let cumulative = 0;

    for (let i = 0; i < bins; i++) {
      const lo = min + i * binWidth;
      const hi = lo + binWidth;
      const count = values.filter((v) => v >= lo && (i === bins - 1 ? v <= hi : v < hi)).length;
      cumulative += count;
      histogram.push({
        label: lo.toFixed(1),
        count,
        cumulative: (cumulative / values.length) * 100,
      });
    }
    return histogram;
  }, [grains, property, bins]);

  const unit = scaleUnit === 'px' ? 'px' : scaleUnit;
  const propLabels: Record<string, string> = {
    major_axis_length: `Major axis (${unit})`,
    minor_axis_length: `Minor axis (${unit})`,
    area: `Area (${unit}${'\u00B2'})`,
  };

  return (
    <div className="p-3">
      {/* Controls */}
      <div className="flex gap-2 mb-3">
        <select
          value={property}
          onChange={(e) => setProperty(e.target.value as any)}
          className="flex-1 px-2 py-1 rounded text-xs"
          style={{ backgroundColor: '#232736', border: '1px solid #2a2e3a', color: '#e4e6eb' }}
        >
          <option value="major_axis_length">Major Axis Length</option>
          <option value="minor_axis_length">Minor Axis Length</option>
          <option value="area">Area</option>
        </select>
        <div className="flex items-center gap-1">
          <span className="text-xs" style={{ color: '#6b7280' }}>Bins:</span>
          <input
            type="number"
            value={bins}
            onChange={(e) => setBins(Math.max(5, Math.min(100, Number(e.target.value))))}
            className="w-12 px-1.5 py-1 rounded text-xs text-center"
            style={{ backgroundColor: '#232736', border: '1px solid #2a2e3a', color: '#e4e6eb' }}
            min={5}
            max={100}
          />
        </div>
      </div>

      {/* Chart */}
      {data.length > 0 ? (
        <div style={{ height: 200 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 5, right: 5, bottom: 20, left: 0 }}>
              <XAxis
                dataKey="label"
                tick={{ fontSize: 9, fill: '#6b7280' }}
                interval="preserveStartEnd"
                angle={-45}
                textAnchor="end"
                height={40}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 9, fill: '#6b7280' }}
                width={30}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 9, fill: '#6b7280' }}
                domain={[0, 100]}
                width={30}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#1a1d27', border: '1px solid #2a2e3a', borderRadius: 8, fontSize: 11 }}
                labelStyle={{ color: '#9ca3af' }}
              />
              <Bar yAxisId="left" dataKey="count" fill="#4f8ef7" radius={[2, 2, 0, 0]} opacity={0.8} />
              <Line yAxisId="right" dataKey="cumulative" stroke="#f28e2b" dot={false} strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-48 flex items-center justify-center text-xs" style={{ color: '#6b7280' }}>
          No data to display
        </div>
      )}

      <p className="text-xs mt-2 text-center" style={{ color: '#6b7280' }}>
        {propLabels[property]} &middot; Orange line = cumulative %
      </p>
    </div>
  );
}
