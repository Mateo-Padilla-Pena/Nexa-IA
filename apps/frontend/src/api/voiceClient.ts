const VOICE_URL = import.meta.env.VITE_VOICE_URL ?? 'http://localhost:3012';

export async function transcribeAudio(blob: Blob): Promise<string> {
  const form = new FormData();
  const extension = blob.type.includes('ogg')
    ? 'ogg'
    : blob.type.includes('wav')
      ? 'wav'
      : 'webm';
  form.append('audio', blob, `recording.${extension}`);

  const response = await fetch(`${VOICE_URL}/speech/transcribe`, {
    method: 'POST',
    body: form,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `STT failed (${response.status})`);
  }

  const data = (await response.json()) as { text?: string };
  return (data.text ?? '').trim();
}

export async function synthesizeSpeech(text: string): Promise<Blob> {
  const response = await fetch(`${VOICE_URL}/tts/synthesize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `TTS failed (${response.status})`);
  }

  return response.blob();
}

/** Progressive PCM playback via AudioContext (s16le length-prefixed frames). */
export async function synthesizeSpeechStream(
  text: string,
  onStart?: () => void,
): Promise<void> {
  const response = await fetch(`${VOICE_URL}/tts/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!response.ok || !response.body) {
    const detail = await response.text();
    throw new Error(detail || `TTS stream failed (${response.status})`);
  }

  const sampleRate = Number(response.headers.get('X-Sample-Rate') ?? 24000);
  const ctx = new AudioContext({ sampleRate });
  onStart?.();

  const reader = response.body.getReader();
  let pending = new Uint8Array(0);
  let nextTime = ctx.currentTime;

  const append = (frame: Uint8Array) => {
    const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
    const sampleCount = frame.byteLength / 2;
    const audioBuffer = ctx.createBuffer(1, sampleCount, sampleRate);
    const channel = audioBuffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = view.getInt16(i * 2, true) / 32768;
    }
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    const startAt = Math.max(nextTime, ctx.currentTime);
    source.start(startAt);
    nextTime = startAt + audioBuffer.duration;
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const merged = new Uint8Array(pending.length + value.length);
    merged.set(pending);
    merged.set(value, pending.length);
    pending = merged;

    while (pending.length >= 4) {
      const len =
        pending[0] | (pending[1] << 8) | (pending[2] << 16) | (pending[3] << 24);
      if (pending.length < 4 + len) break;
      const frame = pending.slice(4, 4 + len);
      pending = pending.slice(4 + len);
      append(frame);
    }
  }

  const remaining = Math.max(0, nextTime - ctx.currentTime) * 1000 + 50;
  await new Promise((r) => setTimeout(r, remaining));
  await ctx.close();
}

export function openVoiceSocket(): WebSocket {
  const wsUrl = VOICE_URL.replace(/^http/, 'ws') + '/voice/ws';
  return new WebSocket(wsUrl);
}
