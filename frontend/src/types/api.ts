export interface UploadResponse {
  image_id: string;
  width: number;
  height: number;
  image_url: string;
}

export interface SegmentRequest {
  min_area?: number;
  patch_size?: number;
  overlap?: number;
  remove_edge_grains?: boolean;
}

export interface ProgressEvent {
  stage: string;
  current: number;
  total: number;
  message: string;
}

export interface SegmentationResult {
  image_id: string;
  grain_count: number;
  grains: import('./grain').Grain[];
}
