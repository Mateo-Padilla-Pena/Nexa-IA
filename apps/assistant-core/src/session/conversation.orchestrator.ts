import {
  BadGatewayException,
  Injectable,
} from '@nestjs/common';
import { SessionEvent, TurnResultDto } from '@nexa/shared';
import { ConversationManager, TurnEventSink } from './conversation.manager';
import { DialogueStore } from './dialogue.store';

@Injectable()
export class ConversationOrchestrator {
  constructor(
    private readonly manager: ConversationManager,
    private readonly dialogueStore: DialogueStore,
  ) {}

  async turn(
    text: string,
    conversationId?: string,
    onEvent?: TurnEventSink,
  ): Promise<TurnResultDto> {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new BadGatewayException('Text is required');
    }

    try {
      return await this.manager.applyTurn(trimmed, conversationId, onEvent);
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : 'Unknown session error';
      throw new BadGatewayException(
        `No se pudo completar el turno. Detalle: ${detail}`,
      );
    }
  }

  async getState(conversationId: string) {
    return this.dialogueStore.get(conversationId);
  }

  /** Deduplicate events that manager already collected vs live sink. */
  mergeEvents(live: SessionEvent[], result: TurnResultDto): SessionEvent[] {
    if (!live.length) return result.events;
    return live;
  }
}
