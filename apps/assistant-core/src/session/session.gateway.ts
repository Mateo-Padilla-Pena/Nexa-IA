import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { IncomingMessage } from 'http';
import { Server, WebSocket } from 'ws';
import { SessionEvent } from '@nexa/shared';
import { ConversationOrchestrator } from './conversation.orchestrator';
import { SessionEventHub } from './session-event.hub';

@WebSocketGateway({ path: '/session/ws' })
export class SessionGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly orchestrator: ConversationOrchestrator,
    private readonly eventHub: SessionEventHub,
  ) {}

  handleConnection(client: WebSocket, _request: IncomingMessage): void {
    client.send(
      JSON.stringify({
        type: 'session.ready',
        at: new Date().toISOString(),
      }),
    );

    client.on('message', (data) => {
      void this.onMessage(client, data.toString());
    });
  }

  private async onMessage(client: WebSocket, raw: string): Promise<void> {
    let payload: {
      type: string;
      text?: string;
      conversationId?: string;
    };
    try {
      payload = JSON.parse(raw) as {
        type: string;
        text?: string;
        conversationId?: string;
      };
    } catch {
      client.send(
        JSON.stringify({ type: 'error', message: 'Invalid JSON frame' }),
      );
      return;
    }

    if (payload.type === 'interrupt') {
      client.send(
        JSON.stringify({
          type: 'session.state',
          state: 'Idle',
          label: 'Interrumpido',
          at: new Date().toISOString(),
        }),
      );
      return;
    }

    if (payload.type !== 'turn' || !payload.text?.trim()) {
      client.send(
        JSON.stringify({ type: 'error', message: 'Expected turn with text' }),
      );
      return;
    }

    const conversationId = payload.conversationId;
    const send = (ev: SessionEvent) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(ev));
      }
      const id = ev.dialogueState?.conversationId ?? conversationId;
      if (id) this.eventHub.publish(id, ev);
    };

    try {
      const result = await this.orchestrator.turn(
        payload.text,
        conversationId,
        send,
      );
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ type: 'turn.result', ...result }));
      }
    } catch (error) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(
          JSON.stringify({
            type: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Session WS turn failed',
          }),
        );
      }
    }
  }
}
