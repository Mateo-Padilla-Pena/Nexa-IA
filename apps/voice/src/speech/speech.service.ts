import {
  BadRequestException,
  Inject,
  Injectable,
} from '@nestjs/common';
import {
  SPEECH_PROVIDER,
  SpeechProvider,
  SpeechTranscribeInput,
} from './providers/speech-provider.interface';

@Injectable()
export class SpeechService {
  constructor(
    @Inject(SPEECH_PROVIDER) private readonly speechProvider: SpeechProvider,
  ) {}

  async transcribe(
    fileOrInput: Express.Multer.File | SpeechTranscribeInput,
  ): Promise<{ text: string }> {
    const input: SpeechTranscribeInput =
      'buffer' in fileOrInput && !('originalname' in fileOrInput)
        ? (fileOrInput as SpeechTranscribeInput)
        : {
            buffer: (fileOrInput as Express.Multer.File).buffer,
            mimeType:
              (fileOrInput as Express.Multer.File).mimetype ||
              'application/octet-stream',
            filename: (fileOrInput as Express.Multer.File).originalname,
          };

    if (!input.buffer?.length) {
      throw new BadRequestException('Audio file is required');
    }

    const result = await this.speechProvider.transcribe(input);
    return { text: result.text };
  }
}
