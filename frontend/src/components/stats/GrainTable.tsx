import { useState, useMemo, useCallback } from 'react';
import { useGrainStore } from '../../stores/useGrainStore';
import { ArrowUpDown, ArrowUp, ArrowDown, Search } from 'lucide-react';

type SortKey = 'id' | 'area' | 'perimeter' | 'major_axis_length' | 'minor_axis_length' | 'aspect_ratio' | 'circularity' | 'orientation';

const COLUMNS: { key: SortKey; label: string; short: string }[] = [
  { key: 'id', label: 'ID', short: 'ID' },
  { key: 'area', label: 'Area', short: 'Area' },
  { key: 'major_axis_length', label: 'Major Axis', short: 'Major' },
  { key: 'minor_axis_length', label: 'Minor Axis', short: 'Minor' },
  { key: 'aspect_ratio', label: 'Aspect Ratio', short: 'AR' },
  { key: 'circularity', label: 'Circularity', short: 'Circ' },
  { key: 'perimeter', label: 'Perimeter', short: 'Perim' },
];

export default function GrainTable() {
  const { grains, selectedIds, selectGrain, setHoveredId } = useGrainStore();
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [filter, setFilter] = useState('');

  const handleSort = useCallback((key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }, [sortKey]);

  const sorted = useMemo(() => {
    let list = [...grains];
    if (filter) {
      const f = filter.toLowerCase();
      list = list.filter((g) => g.id.toString().includes(f));
    }
    list.sort((a, b) => {
      const av = sortKey === 'id' ? a.id : a.properties[sortKey] ?? 0;
      const bv = sortKey === 'id' ? b.id : b.properties[sortKey] ?? 0;
      return sortDir === 'asc' ? av - bv : bv - av;
    });
    return list;
  }, [grains, sortKey, sortDir, filter]);

  const SortIcon = sortDir === 'asc' ? ArrowUp : ArrowDown;

  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="p-2 flex items-center gap-2" style={{ borderBottom: '1px solid #2a2e3a' }}>
        <Search className="w-3.5 h-3.5" style={{ color: '#6b7280' }} />
        <input
          type="text"
          placeholder="Filter by ID..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="flex-1 bg-transparent text-xs outline-none"
          style={{ color: '#e4e6eb' }}
        />
        <span className="text-xs font-mono" style={{ color: '#6b7280' }}>{sorted.length}</span>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0" style={{ backgroundColor: '#13151d' }}>
            <tr>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className="px-2 py-1.5 text-left cursor-pointer select-none whitespace-nowrap"
                  style={{ color: '#6b7280', borderBottom: '1px solid #2a2e3a' }}
                  onClick={() => handleSort(col.key)}
                  title={col.label}
                >
                  <div className="flex items-center gap-1">
                    {col.short}
                    {sortKey === col.key ? (
                      <SortIcon className="w-3 h-3" style={{ color: '#4f8ef7' }} />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 opacity-30" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((grain) => {
              const isSelected = selectedIds.has(grain.id);
              return (
                <tr
                  key={grain.id}
                  className="cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isSelected ? 'rgba(79, 142, 247, 0.15)' : 'transparent',
                  }}
                  onClick={(e) => selectGrain(grain.id, e.shiftKey)}
                  onMouseEnter={() => setHoveredId(grain.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  <td className="px-2 py-1 font-mono" style={{ color: '#9ca3af' }}>{grain.id}</td>
                  <td className="px-2 py-1 font-mono" style={{ color: '#e4e6eb' }}>{grain.properties.area.toFixed(1)}</td>
                  <td className="px-2 py-1 font-mono" style={{ color: '#e4e6eb' }}>{grain.properties.major_axis_length.toFixed(1)}</td>
                  <td className="px-2 py-1 font-mono" style={{ color: '#e4e6eb' }}>{grain.properties.minor_axis_length.toFixed(1)}</td>
                  <td className="px-2 py-1 font-mono" style={{ color: '#e4e6eb' }}>{grain.properties.aspect_ratio.toFixed(2)}</td>
                  <td className="px-2 py-1 font-mono" style={{ color: '#e4e6eb' }}>{grain.properties.circularity.toFixed(3)}</td>
                  <td className="px-2 py-1 font-mono" style={{ color: '#e4e6eb' }}>{grain.properties.perimeter.toFixed(1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
