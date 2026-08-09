import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DialogueSessionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByConversationId(conversationId: string) {
    return this.prisma.dialogueSession.findUnique({
      where: { conversationId },
    });
  }

  upsert(conversationId: string, stateJson: string) {
    return this.prisma.dialogueSession.upsert({
      where: { conversationId },
      create: { conversationId, stateJson },
      update: { stateJson },
    });
  }

  delete(conversationId: string) {
    return this.prisma.dialogueSession.delete({
      where: { conversationId },
    });
  }
}
