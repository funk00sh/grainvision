import { create } from 'zustand';
import type { AppScreen } from '../types/grain';

interface ImageState {
  imageId: string | null;
  imageUrl: string | null;
  width: number;
  height: number;
  screen: AppScreen;
  fileName: string;
  fileSize: number;
  setImage: (id: string, url: string, w: number, h: number, name: string, size: number) => void;
  setScreen: (screen: AppScreen) => void;
  reset: () => void;
}

export const useImageStore = create<ImageState>((set) => ({
  imageId: null,
  imageUrl: null,
  width: 0,
  height: 0,
  screen: 'upload',
  fileName: '',
  fileSize: 0,
  setImage: (id, url, w, h, name, size) =>
    set({ imageId: id, imageUrl: url, width: w, height: h, fileName: name, fileSize: size, screen: 'upload' }),
  setScreen: (screen) => set({ screen }),
  reset: () =>
    set({ imageId: null, imageUrl: null, width: 0, height: 0, screen: 'upload', fileName: '', fileSize: 0 }),
}));
