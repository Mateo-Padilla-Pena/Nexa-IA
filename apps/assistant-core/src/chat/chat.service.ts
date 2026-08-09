import {
  BadGatewayException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConversationStore } from '../infrastructure/conversation.store';
import { ConversationOrchestrator } from '../session/conversation.orchestrator';
import { ChatRequestDto } from './dto/chat.dto';

/** Legacy /chat endpoint — delegates to ConversationOrchestrator. */
@Injectable()
export class ChatService {
  constructor(
    private readonly orchestrator: ConversationOrchestrator,
    private readonly conversationStore: ConversationStore,
  ) {}

  async chat(dto: ChatRequestDto): Promise<{
    conversationId: string;
    reply: string;
  }> {
    try {
      const result = await this.orchestrator.turn(
        dto.message,
        dto.conversationId,
      );
      return {
        conversationId: result.conversationId,
        reply: result.reply,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      const detail =
        error instanceof Error ? error.message : 'Unknown LLM error';
      throw new BadGatewayException(
        `No se pudo contactar al modelo (Ollama). Verifica que esté en ejecución. Detalle: ${detail}`,
      );
    }
  }

  async listMessages(conversationId: string) {
    try {
      return await this.conversationStore.listMessages(conversationId);
    } catch {
      throw new NotFoundException(`Conversation ${conversationId} not found`);
    }
  }
}
