export interface GrainProperties {
  area: number;
  centroid_x: number;
  centroid_y: number;
  major_axis_length: number;
  minor_axis_length: number;
  orientation: number;
  perimeter: number;
  aspect_ratio: number;
  circularity: number;
}

export interface Grain {
  id: number;
  coordinates: [number, number][];
  properties: GrainProperties;
}

export type InteractionMode = 'select' | 'add' | 'delete' | 'merge' | 'scale' | 'pan';

export type AppScreen = 'upload' | 'processing' | 'workspace';
