import { Injectable } from '@nestjs/common';
import {
  SpeechProvider,
  SpeechTranscribeInput,
  SpeechTranscribeResult,
} from './speech-provider.interface';

@Injectable()
export class FasterWhisperProvider implements SpeechProvider {
  private readonly engineUrl =
    process.env.ENGINE_URL ?? 'http://localhost:3013';

  async transcribe(
    input: SpeechTranscribeInput,
  ): Promise<SpeechTranscribeResult> {
    const form = new FormData();
    const blob = new Blob([new Uint8Array(input.buffer)], {
      type: input.mimeType || 'application/octet-stream',
    });
    form.append('audio', blob, input.filename ?? 'audio.webm');

    const response = await fetch(`${this.engineUrl}/internal/stt`, {
      method: 'POST',
      body: form,
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`STT engine error ${response.status}: ${detail}`);
    }

    const data = (await response.json()) as { text?: string };
    return { text: (data.text ?? '').trim() };
  }
}
