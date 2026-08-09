import { onBeforeUnmount, ref } from 'vue';

/**
 * Mic recorder with simple energy-based VAD.
 * Stops automatically after sustained silence once speech was detected.
 */
export function useVadRecorder(options?: {
  silenceMs?: number;
  threshold?: number;
}) {
  const silenceMs = options?.silenceMs ?? 1200;
  const threshold = options?.threshold ?? 0.015;

  const recording = ref(false);
  const error = ref<string | null>(null);
  const speechDetected = ref(false);

  let mediaRecorder: MediaRecorder | null = null;
  let chunks: BlobPart[] = [];
  let stream: MediaStream | null = null;
  let audioContext: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let rafId = 0;
  let silentSince: number | null = null;
  let resolveStop: ((blob: Blob | null) => void) | null = null;

  async function start(): Promise<void> {
    error.value = null;
    speechDetected.value = false;
    silentSince = null;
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
        if (event.data.size > 0) chunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const type = mediaRecorder?.mimeType || 'audio/webm';
        const blob = chunks.length ? new Blob(chunks, { type }) : null;
        chunks = [];
        recording.value = false;
        teardownAudio();
        resolveStop?.(blob);
        resolveStop = null;
        mediaRecorder = null;
      };

      audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      watchVad();

      mediaRecorder.start(250);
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

  function watchVad() {
    if (!analyser) return;
    const data = new Float32Array(analyser.fftSize);

    const tick = () => {
      if (!analyser || !recording.value) return;
      analyser.getFloatTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      const rms = Math.sqrt(sum / data.length);

      if (rms >= threshold) {
        speechDetected.value = true;
        silentSince = null;
      } else if (speechDetected.value) {
        if (silentSince === null) silentSince = performance.now();
        else if (performance.now() - silentSince >= silenceMs) {
          void stop();
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  }

  function stop(): Promise<Blob | null> {
    return new Promise((resolve) => {
      if (!mediaRecorder || mediaRecorder.state === 'inactive') {
        recording.value = false;
        teardownAudio();
        resolve(null);
        return;
      }
      resolveStop = resolve;
      cancelAnimationFrame(rafId);
      mediaRecorder.stop();
    });
  }

  function teardownAudio() {
    cancelAnimationFrame(rafId);
    analyser = null;
    if (audioContext) {
      void audioContext.close();
      audioContext = null;
    }
    stopTracks();
  }

  function stopTracks() {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  onBeforeUnmount(() => {
    if (recording.value) void stop();
    else teardownAudio();
  });

  return {
    recording,
    error,
    speechDetected,
    start,
    stop,
  };
}
