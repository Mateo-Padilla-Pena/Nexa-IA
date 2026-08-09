import { Body, Controller, Header, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Readable } from 'stream';
import { TtsService } from './tts.service';
import { SynthesizeDto } from './dto/synthesize.dto';

@Controller('tts')
export class TtsController {
  constructor(private readonly ttsService: TtsService) {}

  @Post('synthesize')
  @Header('Cache-Control', 'no-store')
  async synthesize(@Body() dto: SynthesizeDto, @Res() res: Response) {
    const result = await this.ttsService.synthesize(dto.text);
    res.setHeader('Content-Type', result.mimeType);
    res.send(result.audio);
  }

  /** Progressive PCM stream (length-prefixed s16le frames). */
  @Post('stream')
  @Header('Cache-Control', 'no-store')
  async stream(@Body() dto: SynthesizeDto, @Res() res: Response) {
    const { response, sampleRate } = await this.ttsService.synthesizeStream(
      dto.text,
    );
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Sample-Rate', String(sampleRate));
    res.setHeader('X-Audio-Format', 's16le');
    res.setHeader('X-Channels', '1');

    if (!response.body) {
      res.status(502).send('Empty TTS stream');
      return;
    }

    const reader = response.body.getReader();
    const nodeStream = new Readable({
      async read() {
        try {
          const { done, value } = await reader.read();
          if (done) {
            this.push(null);
            return;
          }
          this.push(Buffer.from(value));
        } catch (err) {
          this.destroy(err as Error);
        }
      },
    });
    nodeStream.pipe(res);
  }
}
