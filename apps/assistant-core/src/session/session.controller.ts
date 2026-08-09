import {
  Body,
  Controller,
  Get,
  MessageEvent,
  Param,
  Post,
  Res,
  Sse,
} from '@nestjs/common';
import { Response } from 'express';
import { Observable } from 'rxjs';
import { SessionEvent } from '@nexa/shared';
import { ConversationOrchestrator } from './conversation.orchestrator';
import { SessionTurnDto } from './dto/session-turn.dto';
import { SessionEventHub } from './session-event.hub';

@Controller('session')
export class SessionController {
  constructor(
    private readonly orchestrator: ConversationOrchestrator,
    private readonly eventHub: SessionEventHub,
  ) {}

  @Post('turn')
  turn(@Body() dto: SessionTurnDto) {
    return this.orchestrator.turn(dto.text, dto.conversationId);
  }

  @Get(':conversationId/state')
  state(@Param('conversationId') conversationId: string) {
    return this.orchestrator.getState(conversationId);
  }

  /** SSE stream of session events for an active conversation. */
  @Sse(':conversationId/events')
  events(
    @Param('conversationId') conversationId: string,
  ): Observable<MessageEvent> {
    return this.eventHub.observe(conversationId);
  }

  /**
   * Streaming turn: writes SSE events as the turn progresses, ends with final result.
   */
  @Post('turn/stream')
  async turnStream(
    @Body() dto: SessionTurnDto,
    @Res() res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const write = (ev: SessionEvent) => {
      res.write(`event: ${ev.type}\ndata: ${JSON.stringify(ev)}\n\n`);
      if (dto.conversationId) {
        this.eventHub.publish(dto.conversationId, ev);
      }
    };

    try {
      const result = await this.orchestrator.turn(
        dto.text,
        dto.conversationId,
        (ev) => {
          if (ev.dialogueState?.conversationId) {
            this.eventHub.publish(ev.dialogueState.conversationId, ev);
          }
          write(ev);
        },
      );

      // Ensure hub keyed by final conversation id
      for (const ev of result.events) {
        this.eventHub.publish(result.conversationId, ev);
      }

      res.write(
        `event: turn.result\ndata: ${JSON.stringify(result)}\n\n`,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Turn stream failed';
      res.write(
        `event: error\ndata: ${JSON.stringify({ type: 'error', message })}\n\n`,
      );
    } finally {
      res.end();
    }
  }
}
