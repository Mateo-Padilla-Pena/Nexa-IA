import { Module } from '@nestjs/common';
import { LlmModule } from '../llm/llm.module';
import { ToolsModule } from '../tools/tools.module';
import { ConversationManager } from './conversation.manager';
import { ConversationOrchestrator } from './conversation.orchestrator';
import { DialogueStore } from './dialogue.store';
import { SessionController } from './session.controller';
import { SessionEventHub } from './session-event.hub';
import { SessionGateway } from './session.gateway';
import { SlotFillingEngine } from './slot-filling.engine';

@Module({
  imports: [LlmModule, ToolsModule],
  controllers: [SessionController],
  providers: [
    DialogueStore,
    SlotFillingEngine,
    ConversationManager,
    ConversationOrchestrator,
    SessionEventHub,
    SessionGateway,
  ],
  exports: [ConversationOrchestrator, SessionEventHub],
})
export class SessionModule {}
