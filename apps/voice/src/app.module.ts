import { Module } from '@nestjs/common';
import { SpeechModule } from './speech/speech.module';
import { TtsModule } from './tts/tts.module';
import { AudioModule } from './audio/audio.module';

@Module({
  imports: [SpeechModule, TtsModule, AudioModule],
})
export class AppModule {}
