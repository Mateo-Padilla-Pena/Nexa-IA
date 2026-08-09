import { Module } from '@nestjs/common';
import { ConversationsModule } from '../conversations/conversations.module';
import { DialogueSessionsController } from './dialogue-sessions.controller';
import { DialogueSessionsRepository } from './dialogue-sessions.repository';
import { DialogueSessionsService } from './dialogue-sessions.service';

@Module({
  imports: [ConversationsModule],
  controllers: [DialogueSessionsController],
  providers: [DialogueSessionsRepository, DialogueSessionsService],
  exports: [DialogueSessionsService],
})
export class DialogueSessionsModule {}
