import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { IncomingMessage } from 'http';
import { Server, WebSocket } from 'ws';
import { SpeechService } from '../speech/speech.service';
import { TtsService } from '../tts/tts.service';

/**
 * Bidirectional voice socket for future continuous audio.
 * Frames (JSON text):
 * - { type: 'stt', mimeType, filename } then binary audio frame
 * - { type: 'tts', text }
 * Binary responses: PCM frames for TTS, or JSON { type:'transcript', text }
 */
@WebSocketGateway({ path: '/voice/ws' })
export class VoiceGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  private pendingStt = new WeakMap<
    WebSocket,
    { mimeType: string; filename: string }
  >();

  constructor(
    private readonly speechService: SpeechService,
    private readonly ttsService: TtsService,
  ) {}

  handleConnection(client: WebSocket, _req: IncomingMessage): void {
    client.send(JSON.stringify({ type: 'voice.ready' }));

    client.on('message', (data, isBinary) => {
      void this.onMessage(client, data, isBinary);
    });
  }

  private async onMessage(
    client: WebSocket,
    data: Buffer | ArrayBuffer | Buffer[],
    isBinary: boolean,
  ): Promise<void> {
    if (isBinary) {
      const meta = this.pendingStt.get(client);
      if (!meta) {
        client.send(
          JSON.stringify({ type: 'error', message: 'Send stt meta first' }),
        );
        return;
      }
      this.pendingStt.delete(client);
      try {
        const buffer = Buffer.isBuffer(data)
          ? data
          : Buffer.from(data as ArrayBuffer);
        const result = await this.speechService.transcribe({
          buffer,
          mimeType: meta.mimeType,
          filename: meta.filename,
        });
        client.send(
          JSON.stringify({ type: 'transcript', text: result.text }),
        );
      } catch (error) {
        client.send(
          JSON.stringify({
            type: 'error',
            message:
              error instanceof Error ? error.message : 'STT failed',
          }),
        );
      }
      return;
    }

    let payload: { type: string; text?: string; mimeType?: string; filename?: string };
    try {
      payload = JSON.parse(data.toString()) as typeof payload;
    } catch {
      client.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' }));
      return;
    }

    if (payload.type === 'stt') {
      this.pendingStt.set(client, {
        mimeType: payload.mimeType ?? 'audio/webm',
        filename: payload.filename ?? 'audio.webm',
      });
      client.send(JSON.stringify({ type: 'stt.ready' }));
      return;
    }

    if (payload.type === 'tts' && payload.text) {
      try {
        const { response, sampleRate } = await this.ttsService.synthesizeStream(
          payload.text,
        );
        client.send(
          JSON.stringify({
            type: 'tts.start',
            sampleRate,
            format: 's16le',
            channels: 1,
          }),
        );
        if (!response.body) {
          client.send(JSON.stringify({ type: 'tts.end' }));
          return;
        }
        const reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (client.readyState === WebSocket.OPEN) {
            client.send(value);
          }
        }
        client.send(JSON.stringify({ type: 'tts.end' }));
      } catch (error) {
        client.send(
          JSON.stringify({
            type: 'error',
            message:
              error instanceof Error ? error.message : 'TTS stream failed',
          }),
        );
      }
    }
  }
}
