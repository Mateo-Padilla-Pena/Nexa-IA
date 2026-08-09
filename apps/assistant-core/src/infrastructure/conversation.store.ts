import { Injectable } from '@nestjs/common';
import { ApiHttpClient } from './api-http.client';

export type StoredMessageRole = 'USER' | 'ASSISTANT' | 'SYSTEM' | 'TOOL';

export interface StoredMessage {
  id: string;
  conversationId: string;
  role: StoredMessageRole;
  content: string;
  toolName: string | null;
  toolCallId: string | null;
  createdAt: string;
}

export interface StoredConversation {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class ConversationStore {
  constructor(private readonly api: ApiHttpClient) {}

  createConversation(title?: string): Promise<StoredConversation> {
    return this.api.post<StoredConversation>('/conversations', { title });
  }

  getConversation(id: string): Promise<StoredConversation> {
    return this.api.get<StoredConversation>(`/conversations/${id}`);
  }

  listMessages(conversationId: string): Promise<StoredMessage[]> {
    return this.api.get<StoredMessage[]>(
      `/conversations/${conversationId}/messages`,
    );
  }

  appendMessage(
    conversationId: string,
    data: {
      role: StoredMessageRole;
      content: string;
      toolName?: string;
      toolCallId?: string;
    },
  ): Promise<StoredMessage> {
    return this.api.post<StoredMessage>(
      `/conversations/${conversationId}/messages`,
      data,
    );
  }
}
