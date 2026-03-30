import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 300000, // 5 min for large image segmentation
});

export default api;

export async function uploadImage(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function startSegmentation(imageId: string, params?: {
  method?: 'seg' | 'cellpose';
  min_area?: number;
  patch_size?: number;
  overlap?: number;
  remove_edge_grains?: boolean;
  cellpose_diameter?: number | null;
}) {
  const { data } = await api.post(`/segment/${imageId}`, params || {});
  return data;
}

export async function getSegmentationResult(imageId: string) {
  const { data } = await api.get(`/segment/${imageId}/result`);
  return data;
}

export async function deleteGrains(imageId: string, grainIds: number[]) {
  const { data } = await api.delete(`/grains/${imageId}`, { data: { grain_ids: grainIds } });
  return data;
}

export async function addGrain(imageId: string, points: [number, number][], negativePoints: [number, number][] = []) {
  const { data } = await api.post(`/grains/${imageId}/add`, { points, negative_points: negativePoints });
  return data;
}

export async function mergeGrains(imageId: string, grainIds: number[]) {
  const { data } = await api.post(`/grains/${imageId}/merge`, { grain_ids: grainIds });
  return data;
}

export async function setScale(imageId: string, pixelLength: number, realLength: number, unit: string) {
  const { data } = await api.post(`/scale/${imageId}`, {
    pixel_length: pixelLength,
    real_length: realLength,
    unit,
  });
  return data;
}

export function getExportUrl(imageId: string, format: 'csv' | 'mask' | 'overlay'): string {
  return `/api/export/${imageId}/${format}`;
}
