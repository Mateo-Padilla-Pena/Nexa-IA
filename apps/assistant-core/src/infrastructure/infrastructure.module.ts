import { Global, Module } from '@nestjs/common';
import { ApiHttpClient } from './api-http.client';
import { ConversationStore } from './conversation.store';

@Global()
@Module({
  providers: [ApiHttpClient, ConversationStore],
  exports: [ApiHttpClient, ConversationStore],
})
export class InfrastructureModule {}
