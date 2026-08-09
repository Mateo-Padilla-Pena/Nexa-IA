import { Module } from '@nestjs/common';
import { ChatModule } from './chat/chat.module';
import { LlmModule } from './llm/llm.module';
import { ToolsModule } from './tools/tools.module';
import { InfrastructureModule } from './infrastructure/infrastructure.module';
import { SessionModule } from './session/session.module';

@Module({
  imports: [
    InfrastructureModule,
    LlmModule,
    ToolsModule,
    ChatModule,
    SessionModule,
  ],
})
export class AppModule {}
