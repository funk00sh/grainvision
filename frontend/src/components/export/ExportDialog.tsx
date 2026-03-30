import { FileSpreadsheet, Image, Layers, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { useImageStore } from '../../stores/useImageStore';
import { getExportUrl } from '../../api/client';

export default function ExportPanel() {
  const imageId = useImageStore((s) => s.imageId);
  const [copied, setCopied] = useState(false);

  if (!imageId) return null;

  const exports = [
    {
      label: 'Download CSV',
      description: 'All grain measurements as a spreadsheet',
      icon: FileSpreadsheet,
      url: getExportUrl(imageId, 'csv'),
      color: '#22c55e',
    },
    {
      label: 'Download Overlay',
      description: 'Image with colored grain masks overlaid',
      icon: Image,
      url: getExportUrl(imageId, 'overlay'),
      color: '#4f8ef7',
    },
    {
      label: 'Download Mask',
      description: 'Binary segmentation mask (white grains, black background)',
      icon: Layers,
      url: getExportUrl(imageId, 'mask'),
      color: '#f28e2b',
    },
  ];

  const handleCopyCitation = () => {
    navigator.clipboard.writeText(
      'Sylvester, Z. (2024). segmenteverygrain: A Python package for grain segmentation. https://github.com/zsylvester/segmenteverygrain'
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-4 space-y-3">
      {exports.map((exp) => (
        <a
          key={exp.label}
          href={exp.url}
          download
          className="flex items-center gap-3 p-3 rounded-lg transition-colors"
          style={{ backgroundColor: '#1a1d27', border: '1px solid #2a2e3a' }}
        >
          <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${exp.color}15`, border: `1px solid ${exp.color}30` }}>
            <exp.icon className="w-4 h-4" style={{ color: exp.color }} />
          </div>
          <div>
            <p className="text-sm font-medium" style={{ color: '#e4e6eb' }}>{exp.label}</p>
            <p className="text-xs" style={{ color: '#6b7280' }}>{exp.description}</p>
          </div>
        </a>
      ))}

      <div className="pt-2" style={{ borderTop: '1px solid #2a2e3a' }}>
        <button
          onClick={handleCopyCitation}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs transition-colors"
          style={{ backgroundColor: '#1a1d27', color: '#9ca3af', border: '1px solid #2a2e3a' }}
        >
          {copied ? <Check className="w-3.5 h-3.5" style={{ color: '#22c55e' }} /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied!' : 'Copy Citation'}
        </button>
        <p className="text-xs mt-2 text-center" style={{ color: '#6b7280' }}>
          Please cite segmenteverygrain if you use this tool in your research
        </p>
      </div>
    </div>
  );
}
