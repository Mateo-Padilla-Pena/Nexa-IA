import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  VOICE_PROVIDER,
  VoiceProvider,
} from './providers/voice-provider.interface';
import { KokoroProvider } from './providers/kokoro.provider';

@Injectable()
export class TtsService {
  constructor(
    @Inject(VOICE_PROVIDER) private readonly voiceProvider: VoiceProvider,
    private readonly kokoro: KokoroProvider,
  ) {}

  async synthesize(text: string): Promise<{ audio: Buffer; mimeType: string }> {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new BadRequestException('Text is required');
    }

    return this.voiceProvider.synthesize({ text: trimmed });
  }

  async synthesizeStream(text: string) {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new BadRequestException('Text is required');
    }
    return this.kokoro.synthesizeStream(trimmed);
  }
}
