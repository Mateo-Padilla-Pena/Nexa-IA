import { onBeforeUnmount, ref } from 'vue';

const AUTOPLAY_KEY = 'nexa.voice.autoplay';

export function useTtsPlayback() {
  const playing = ref(false);
  const autoplayEnabled = ref(readAutoplay());

  let currentAudio: HTMLAudioElement | null = null;
  let currentUrl: string | null = null;

  function readAutoplay(): boolean {
    const raw = localStorage.getItem(AUTOPLAY_KEY);
    if (raw === null) return true;
    return raw === 'true';
  }

  function setAutoplay(enabled: boolean) {
    autoplayEnabled.value = enabled;
    localStorage.setItem(AUTOPLAY_KEY, String(enabled));
  }

  function stop() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.src = '';
      currentAudio = null;
    }
    if (currentUrl) {
      URL.revokeObjectURL(currentUrl);
      currentUrl = null;
    }
    playing.value = false;
  }

  async function play(blob: Blob): Promise<void> {
    stop();
    currentUrl = URL.createObjectURL(blob);
    currentAudio = new Audio(currentUrl);
    playing.value = true;

    currentAudio.onended = () => {
      playing.value = false;
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
        currentUrl = null;
      }
      currentAudio = null;
    };

    currentAudio.onerror = () => {
      playing.value = false;
    };

    await currentAudio.play();
  }

  async function playIfEnabled(blob: Blob): Promise<void> {
    if (!autoplayEnabled.value) return;
    await play(blob);
  }

  onBeforeUnmount(() => {
    stop();
  });

  return {
    playing,
    autoplayEnabled,
    setAutoplay,
    play,
    playIfEnabled,
    stop,
  };
}
