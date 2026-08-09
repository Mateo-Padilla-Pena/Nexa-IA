import { Module } from '@nestjs/common';
import { OllamaClient } from './llm.client';
import { LLM_CLIENT } from './llm.types';

@Module({
  providers: [
    OllamaClient,
    {
      provide: LLM_CLIENT,
      useExisting: OllamaClient,
    },
  ],
  exports: [LLM_CLIENT, OllamaClient],
})
export class LlmModule {}
