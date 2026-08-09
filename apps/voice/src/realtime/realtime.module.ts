import { Module } from '@nestjs/common';
import { VoiceGateway } from './voice.gateway';
import { SpeechModule } from '../speech/speech.module';
import { TtsModule } from '../tts/tts.module';

@Module({
  imports: [SpeechModule, TtsModule],
  providers: [VoiceGateway],
})
export class RealtimeModule {}
