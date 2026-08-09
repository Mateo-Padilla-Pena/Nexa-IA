import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { TasksModule } from './tasks/tasks.module';
import { RemindersModule } from './reminders/reminders.module';
import { ConversationsModule } from './conversations/conversations.module';
import { MessagesModule } from './messages/messages.module';
import { DialogueSessionsModule } from './dialogue-sessions/dialogue-sessions.module';

@Module({
  imports: [
    PrismaModule,
    TasksModule,
    RemindersModule,
    ConversationsModule,
    MessagesModule,
    DialogueSessionsModule,
  ],
})
export class AppModule {}
