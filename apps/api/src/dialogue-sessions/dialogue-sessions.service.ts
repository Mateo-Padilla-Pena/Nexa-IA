import { Injectable, NotFoundException } from '@nestjs/common';
import { ConversationsRepository } from '../conversations/conversations.repository';
import { DialogueSessionsRepository } from './dialogue-sessions.repository';
import { UpsertDialogueSessionDto } from './dto/dialogue-session.dto';

@Injectable()
export class DialogueSessionsService {
  constructor(
    private readonly dialogueSessionsRepository: DialogueSessionsRepository,
    private readonly conversationsRepository: ConversationsRepository,
  ) {}

  async getByConversationId(conversationId: string) {
    await this.ensureConversation(conversationId);
    const row =
      await this.dialogueSessionsRepository.findByConversationId(
        conversationId,
      );
    if (!row) {
      return null;
    }
    return this.toDto(row);
  }

  async upsert(conversationId: string, dto: UpsertDialogueSessionDto) {
    await this.ensureConversation(conversationId);
    const stateJson = JSON.stringify(dto.state);
    const row = await this.dialogueSessionsRepository.upsert(
      conversationId,
      stateJson,
    );
    return this.toDto(row);
  }

  private async ensureConversation(conversationId: string) {
    const conversation =
      await this.conversationsRepository.findById(conversationId);
    if (!conversation) {
      throw new NotFoundException(`Conversation ${conversationId} not found`);
    }
  }

  private toDto(row: {
    conversationId: string;
    stateJson: string;
    updatedAt: Date;
  }) {
    return {
      conversationId: row.conversationId,
      state: JSON.parse(row.stateJson) as Record<string, unknown>,
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
