import { Injectable } from '@nestjs/common';
import { Message, MessageRole, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateMessageData {
  conversationId: string;
  role: MessageRole;
  content: string;
  toolName?: string | null;
  toolCallId?: string | null;
}

@Injectable()
export class MessagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateMessageData): Promise<Message> {
    return this.prisma.message.create({
      data: {
        conversationId: data.conversationId,
        role: data.role,
        content: data.content,
        toolName: data.toolName ?? null,
        toolCallId: data.toolCallId ?? null,
      },
    });
  }

  findByConversationId(conversationId: string): Promise<Message[]> {
    return this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });
  }

  deleteByConversationId(conversationId: string): Promise<Prisma.BatchPayload> {
    return this.prisma.message.deleteMany({ where: { conversationId } });
  }
}
