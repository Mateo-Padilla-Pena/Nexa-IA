import { Injectable } from '@nestjs/common';
import {
  DialogueState,
  createIdleDialogueState,
} from '@nexa/shared';
import { ApiHttpClient } from '../infrastructure/api-http.client';

interface DialogueSessionRow {
  conversationId: string;
  state: DialogueState;
  updatedAt: string;
}

@Injectable()
export class DialogueStore {
  constructor(private readonly api: ApiHttpClient) {}

  async get(conversationId: string): Promise<DialogueState> {
    try {
      const row = await this.api.get<DialogueSessionRow | null>(
        `/conversations/${conversationId}/dialogue-session`,
      );
      if (!row?.state) {
        return createIdleDialogueState(conversationId);
      }
      return {
        ...createIdleDialogueState(conversationId),
        ...row.state,
        conversationId,
      };
    } catch {
      return createIdleDialogueState(conversationId);
    }
  }

  async save(state: DialogueState): Promise<DialogueState> {
    const row = await this.api.put<DialogueSessionRow>(
      `/conversations/${state.conversationId}/dialogue-session`,
      { state },
    );
    return {
      ...createIdleDialogueState(state.conversationId),
      ...row.state,
      conversationId: state.conversationId,
    };
  }
}
