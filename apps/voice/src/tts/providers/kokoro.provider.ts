import { Injectable } from '@nestjs/common';
import {
  VoiceProvider,
  VoiceSynthesizeInput,
  VoiceSynthesizeResult,
} from './voice-provider.interface';

@Injectable()
export class KokoroProvider implements VoiceProvider {
  private readonly engineUrl =
    process.env.ENGINE_URL ?? 'http://localhost:3013';

  async synthesize(
    input: VoiceSynthesizeInput,
  ): Promise<VoiceSynthesizeResult> {
    const response = await fetch(`${this.engineUrl}/internal/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: input.text }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`TTS engine error ${response.status}: ${detail}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return {
      audio: Buffer.from(arrayBuffer),
      mimeType: response.headers.get('content-type') ?? 'audio/wav',
    };
  }

  async synthesizeStream(text: string): Promise<{
    response: Response;
    sampleRate: number;
  }> {
    const response = await fetch(`${this.engineUrl}/internal/tts/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`TTS stream error ${response.status}: ${detail}`);
    }

    return {
      response,
      sampleRate: Number(response.headers.get('X-Sample-Rate') ?? 24000),
    };
  }
}
