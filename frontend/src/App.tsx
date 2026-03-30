import { useImageStore } from './stores/useImageStore';
import AppShell from './components/layout/AppShell';
import UploadScreen from './components/upload/UploadScreen';
import GrainCanvas from './components/canvas/GrainCanvas';
import StatsPanel from './components/stats/StatsPanel';

export default function App() {
  const screen = useImageStore((s) => s.screen);

  return (
    <AppShell>
      {screen === 'upload' || screen === 'processing' ? (
        <UploadScreen />
      ) : (
        <div className="flex h-full">
          {/* Left: Canvas */}
          <div className="flex-1 min-w-0">
            <GrainCanvas />
          </div>
          {/* Right: Stats Panel */}
          <div className="w-[350px] flex-shrink-0">
            <StatsPanel />
          </div>
        </div>
      )}
    </AppShell>
  );
}
