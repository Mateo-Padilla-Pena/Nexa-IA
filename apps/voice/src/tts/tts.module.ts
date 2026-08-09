import { Module } from '@nestjs/common';
import { TtsController } from './tts.controller';
import { TtsService } from './tts.service';
import { KokoroProvider } from './providers/kokoro.provider';
import { VOICE_PROVIDER } from './providers/voice-provider.interface';

@Module({
  controllers: [TtsController],
  providers: [
    TtsService,
    KokoroProvider,
    {
      provide: VOICE_PROVIDER,
      useExisting: KokoroProvider,
    },
  ],
  exports: [TtsService],
})
export class TtsModule {}
