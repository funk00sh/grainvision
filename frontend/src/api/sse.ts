import type { ProgressEvent } from '../types/api';

export function subscribeToProgress(
  imageId: string,
  onProgress: (data: ProgressEvent) => void,
  onComplete: () => void,
  onError: (err: Error) => void,
): () => void {
  const eventSource = new EventSource(`/api/segment/${imageId}/progress`);

  eventSource.addEventListener('progress', (e: MessageEvent) => {
    try {
      const data: ProgressEvent = JSON.parse(e.data);
      onProgress(data);
      if (data.stage === 'complete') {
        eventSource.close();
        onComplete();
      } else if (data.stage === 'error') {
        eventSource.close();
        onError(new Error(data.message));
      }
    } catch (err) {
      // ignore parse errors
    }
  });

  eventSource.onerror = () => {
    eventSource.close();
    onError(new Error('Connection to server lost'));
  };

  return () => eventSource.close();
}
