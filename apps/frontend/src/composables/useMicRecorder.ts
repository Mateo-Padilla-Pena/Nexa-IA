import { onBeforeUnmount, ref } from 'vue';

export function useMicRecorder() {
  const recording = ref(false);
  const error = ref<string | null>(null);

  let mediaRecorder: MediaRecorder | null = null;
  let chunks: BlobPart[] = [];
  let stream: MediaStream | null = null;

  async function start(): Promise<void> {
    error.value = null;
    if (recording.value) return;

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunks = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      mediaRecorder.start();
      recording.value = true;
    } catch (err) {
      error.value =
        err instanceof Error
          ? err.message
          : 'No se pudo acceder al micrófono';
      stopTracks();
      throw err;
    }
  }

  function stop(): Promise<Blob | null> {
    return new Promise((resolve) => {
      if (!mediaRecorder || mediaRecorder.state === 'inactive') {
        recording.value = false;
        stopTracks();
        resolve(null);
        return;
      }

      mediaRecorder.onstop = () => {
        const type = mediaRecorder?.mimeType || 'audio/webm';
        const blob = chunks.length ? new Blob(chunks, { type }) : null;
        chunks = [];
        recording.value = false;
        stopTracks();
        mediaRecorder = null;
        resolve(blob);
      };

      mediaRecorder.stop();
    });
  }

  function stopTracks() {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  onBeforeUnmount(() => {
    if (recording.value) {
      void stop();
    } else {
      stopTracks();
    }
  });

  return {
    recording,
    error,
    start,
    stop,
  };
}
