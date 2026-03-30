import { create } from 'zustand';
import type { Grain } from '../types/grain';

interface GrainState {
  grains: Grain[];
  selectedIds: Set<number>;
  hoveredId: number | null;
  history: Grain[][];
  scaleUnit: string;
  pxPerM: number;

  setGrains: (grains: Grain[]) => void;
  selectGrain: (id: number, multi?: boolean) => void;
  deselectAll: () => void;
  setHoveredId: (id: number | null) => void;
  removeGrains: (ids: number[]) => void;
  addGrain: (grain: Grain) => void;
  pushHistory: () => void;
  undo: () => void;
  setScale: (pxPerM: number, unit: string) => void;
  reset: () => void;
}

export const useGrainStore = create<GrainState>((set) => ({
  grains: [],
  selectedIds: new Set(),
  hoveredId: null,
  history: [],
  scaleUnit: 'px',
  pxPerM: 1.0,

  setGrains: (grains) => set({ grains, selectedIds: new Set(), hoveredId: null }),

  selectGrain: (id, multi = false) =>
    set((state) => {
      const newSelected = new Set(multi ? state.selectedIds : []);
      if (newSelected.has(id)) {
        newSelected.delete(id);
      } else {
        newSelected.add(id);
      }
      return { selectedIds: newSelected };
    }),

  deselectAll: () => set({ selectedIds: new Set() }),

  setHoveredId: (id) => set({ hoveredId: id }),

  removeGrains: (ids) =>
    set((state) => {
      const idSet = new Set(ids);
      const remaining = state.grains.filter((g) => !idSet.has(g.id));
      // Re-index
      const reindexed = remaining.map((g, i) => ({ ...g, id: i }));
      return { grains: reindexed, selectedIds: new Set() };
    }),

  addGrain: (grain) =>
    set((state) => ({
      grains: [...state.grains, { ...grain, id: state.grains.length }],
    })),

  pushHistory: () =>
    set((state) => ({
      history: [...state.history.slice(-20), [...state.grains]],
    })),

  undo: () =>
    set((state) => {
      if (state.history.length === 0) return state;
      const prev = state.history[state.history.length - 1];
      return {
        grains: prev,
        history: state.history.slice(0, -1),
        selectedIds: new Set(),
      };
    }),

  setScale: (pxPerM, unit) => set({ pxPerM, scaleUnit: unit }),

  reset: () =>
    set({
      grains: [],
      selectedIds: new Set(),
      hoveredId: null,
      history: [],
      scaleUnit: 'px',
      pxPerM: 1.0,
    }),
}));
