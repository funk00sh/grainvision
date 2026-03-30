import { useState } from 'react';
import { BarChart3, Table2, Ruler, Download } from 'lucide-react';
import SummaryCards from './SummaryCards';
import Histogram from './Histogram';
import GrainTable from './GrainTable';
import ExportPanel from '../export/ExportDialog';
import ScalePanel from './ScalePanel';

type Tab = 'summary' | 'table' | 'scale' | 'export';

const TABS: { key: Tab; label: string; icon: React.ElementType }[] = [
  { key: 'summary', label: 'Summary', icon: BarChart3 },
  { key: 'table', label: 'Table', icon: Table2 },
  { key: 'scale', label: 'Scale', icon: Ruler },
  { key: 'export', label: 'Export', icon: Download },
];

export default function StatsPanel() {
  const [tab, setTab] = useState<Tab>('summary');

  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: '#0f1117', borderLeft: '1px solid #2a2e3a' }}>
      {/* Tab bar */}
      <div className="flex" style={{ borderBottom: '1px solid #2a2e3a' }}>
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2.5 text-xs transition-colors"
            style={{
              color: tab === key ? '#4f8ef7' : '#6b7280',
              borderBottom: tab === key ? '2px solid #4f8ef7' : '2px solid transparent',
            }}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-auto">
        {tab === 'summary' && (
          <div>
            <SummaryCards />
            <Histogram />
          </div>
        )}
        {tab === 'table' && <GrainTable />}
        {tab === 'scale' && <ScalePanel />}
        {tab === 'export' && <ExportPanel />}
      </div>
    </div>
  );
}
