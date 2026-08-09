import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { IncomingMessage } from 'http';
import { Server, WebSocket } from 'ws';
import { TtsService } from '../tts/tts.service';
import { SpeechService } from '../speech/speech.service';

/**
 * Bidirectional voice socket for future continuous audio.
 * Frames:
 * - JSON { type: 'tts', text } → binary PCM frames (4-byte len + s16le)
 * - Binary audio blob then JSON { type: 'stt.done', mimeType } → { type: 'stt.result', text }
 */
@WebSocketGateway({ path: '/voice/ws' })
export class VoiceGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  private readonly pendingAudio = new WeakMap<WebSocket, Buffer[]>();

  constructor(
    private readonly tts: TtsService,
    private readonly speech: SpeechService,
  ) {}

  handleConnection(client: WebSocket, _req: IncomingMessage): void {
    this.pendingAudio.set(client, []);
    client.send(
      JSON.stringify({ type: 'voice.ready', at: new Date().toISOString() }),
    );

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
      const chunks = this.pendingAudio.get(client) ?? [];
      chunks.push(Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer));
      this.pendingAudio.set(client, chunks);
      return;
    }

    const rawText = Buffer.isBuffer(data)
      ? data.toString()
      : Array.isArray(data)
        ? Buffer.concat(data).toString()
        : Buffer.from(data).toString();

    let payload: { type: string; text?: string; mimeType?: string; filename?: string };
    try {
      payload = JSON.parse(rawText) as {
        type: string;
        text?: string;
        mimeType?: string;
        filename?: string;
      };
    } catch {
      client.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' }));
      return;
    }

    if (payload.type === 'tts' && payload.text) {
      try {
        const { response, sampleRate } = await this.tts.synthesizeStream(
          payload.text,
        );
        client.send(
          JSON.stringify({
            type: 'tts.meta',
            sampleRate,
            format: 's16le',
            channels: 1,
          }),
        );
        if (!response.body) {
          client.send(JSON.stringify({ type: 'error', message: 'Empty stream' }));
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
      } catch (err) {
        client.send(
          JSON.stringify({
            type: 'error',
            message: err instanceof Error ? err.message : 'TTS failed',
          }),
        );
      }
      return;
    }

    if (payload.type === 'stt.done') {
      const chunks = this.pendingAudio.get(client) ?? [];
      this.pendingAudio.set(client, []);
      const buffer = Buffer.concat(chunks);
      try {
        const result = await this.speech.transcribe({
          buffer,
          mimeType: payload.mimeType ?? 'audio/webm',
          filename: payload.filename ?? 'audio.webm',
        });
        client.send(JSON.stringify({ type: 'stt.result', text: result.text }));
      } catch (err) {
        client.send(
          JSON.stringify({
            type: 'error',
            message: err instanceof Error ? err.message : 'STT failed',
          }),
        );
      }
    }
  }
}
