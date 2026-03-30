import { Microscope, Github, Moon, Sun } from 'lucide-react';
import { useUIStore } from '../../stores/useUIStore';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { darkMode, toggleDarkMode } = useUIStore();

  return (
    <div className="flex flex-col h-screen w-screen">
      {/* Navbar */}
      <header className="flex items-center justify-between px-5 py-2.5 border-b"
        style={{ backgroundColor: '#13151d', borderColor: '#2a2e3a' }}>
        <div className="flex items-center gap-2.5">
          <Microscope className="w-6 h-6" style={{ color: '#4f8ef7' }} />
          <h1 className="text-lg font-semibold tracking-tight" style={{ color: '#e4e6eb' }}>
            GrainVision
          </h1>
          <span className="text-xs px-2 py-0.5 rounded-full ml-2"
            style={{ backgroundColor: '#1e2130', color: '#9ca3af', border: '1px solid #2a2e3a' }}>
            v1.0
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleDarkMode}
            className="p-1.5 rounded-md transition-colors hover:bg-white/5"
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="w-4 h-4" style={{ color: '#9ca3af' }} /> : <Moon className="w-4 h-4" style={{ color: '#9ca3af' }} />}
          </button>
          <a
            href="https://github.com/zsylvester/segmenteverygrain"
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-md transition-colors hover:bg-white/5"
            title="segmenteverygrain on GitHub"
          >
            <Github className="w-4 h-4" style={{ color: '#9ca3af' }} />
          </a>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
