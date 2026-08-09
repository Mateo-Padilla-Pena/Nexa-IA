import { Injectable } from '@nestjs/common';
import { Message } from '@prisma/client';
import {
  CreateMessageData,
  MessagesRepository,
} from './messages.repository';

@Injectable()
export class MessagesService {
  constructor(private readonly messagesRepository: MessagesRepository) {}

  create(data: CreateMessageData): Promise<Message> {
    return this.messagesRepository.create(data);
  }

  listByConversation(conversationId: string): Promise<Message[]> {
    return this.messagesRepository.findByConversationId(conversationId);
  }
}
