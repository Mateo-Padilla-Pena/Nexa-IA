import { Module } from '@nestjs/common';
import { SpeechModule } from '../speech/speech.module';
import { TtsModule } from '../tts/tts.module';
import { VoiceGateway } from './voice.gateway';

@Module({
  imports: [SpeechModule, TtsModule],
  providers: [VoiceGateway],
})
export class AudioModule {}
