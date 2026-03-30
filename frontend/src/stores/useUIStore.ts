import { create } from 'zustand';
import type { InteractionMode } from '../types/grain';

interface UIState {
  mode: InteractionMode;
  showOverlay: boolean;
  showRadii: boolean;
  showMaskOnly: boolean;
  showStats: boolean;
  darkMode: boolean;
  uniformColor: string | null; // null = multi-color palette, string = single color hex
  setMode: (mode: InteractionMode) => void;
  toggleOverlay: () => void;
  toggleRadii: () => void;
  toggleMaskOnly: () => void;
  toggleStats: () => void;
  toggleDarkMode: () => void;
  setUniformColor: (color: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  mode: 'select',
  showOverlay: true,
  showRadii: false,
  showMaskOnly: false,
  showStats: true,
  darkMode: true,
  uniformColor: null,
  setMode: (mode) => set({ mode }),
  toggleOverlay: () => set((s) => ({ showOverlay: !s.showOverlay })),
  toggleRadii: () => set((s) => ({ showRadii: !s.showRadii })),
  toggleMaskOnly: () => set((s) => ({ showMaskOnly: !s.showMaskOnly })),
  toggleStats: () => set((s) => ({ showStats: !s.showStats })),
  toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),
  setUniformColor: (color) => set({ uniformColor: color }),
}));
