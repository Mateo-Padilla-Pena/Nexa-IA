import { Module } from '@nestjs/common';
import { SpeechController } from './speech.controller';
import { SpeechService } from './speech.service';
import { FasterWhisperProvider } from './providers/faster-whisper.provider';
import { SPEECH_PROVIDER } from './providers/speech-provider.interface';

@Module({
  controllers: [SpeechController],
  providers: [
    SpeechService,
    FasterWhisperProvider,
    {
      provide: SPEECH_PROVIDER,
      useExisting: FasterWhisperProvider,
    },
  ],
  exports: [SpeechService],
})
export class SpeechModule {}
