import { Injectable, NotFoundException } from '@nestjs/common';
import { Conversation, Message } from '@prisma/client';
import { ConversationsRepository } from './conversations.repository';
import { MessagesRepository } from '../messages/messages.repository';
import {
  CreateConversationDto,
  CreateMessageDto,
} from './dto/conversation.dto';

@Injectable()
export class ConversationsService {
  constructor(
    private readonly conversationsRepository: ConversationsRepository,
    private readonly messagesRepository: MessagesRepository,
  ) {}

  create(dto: CreateConversationDto = {}): Promise<Conversation> {
    return this.conversationsRepository.create({
      title: dto.title,
    });
  }

  list(): Promise<Conversation[]> {
    return this.conversationsRepository.findMany();
  }

  async getById(id: string): Promise<Conversation> {
    const conversation = await this.conversationsRepository.findById(id);
    if (!conversation) {
      throw new NotFoundException(`Conversation ${id} not found`);
    }
    return conversation;
  }

  async delete(id: string): Promise<Conversation> {
    await this.getById(id);
    return this.conversationsRepository.delete(id);
  }

  async listMessages(conversationId: string): Promise<Message[]> {
    await this.getById(conversationId);
    return this.messagesRepository.findByConversationId(conversationId);
  }

  async appendMessage(
    conversationId: string,
    dto: CreateMessageDto,
  ): Promise<Message> {
    const conversation = await this.getById(conversationId);
    const message = await this.messagesRepository.create({
      conversationId,
      role: dto.role,
      content: dto.content,
      toolName: dto.toolName,
      toolCallId: dto.toolCallId,
    });

    const updates: { updatedAt: Date; title?: string } = {
      updatedAt: new Date(),
    };
    if (!conversation.title && dto.role === 'USER') {
      updates.title = dto.content.trim().slice(0, 60);
    }
    await this.conversationsRepository.update(conversationId, updates);
    return message;
  }
}
