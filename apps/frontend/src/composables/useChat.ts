import { ref } from 'vue';
import { sendChatMessage } from '../api/chatClient';
import { api, StoredMessage } from '../api/apiClient';

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
}

export interface SendResult {
  conversationId?: string;
  reply?: string;
}

function mapStored(messages: StoredMessage[]): ChatMessage[] {
  return messages
    .filter((m) => m.role === 'USER' || m.role === 'ASSISTANT')
    .map((m) => ({
      id: m.id,
      role: m.role === 'USER' ? 'user' : 'assistant',
      content: m.content,
    }));
}

export function useChat() {
  const messages = ref<ChatMessage[]>([]);
  const conversationId = ref<string | undefined>();
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function loadConversation(id?: string) {
    error.value = null;
    if (!id) {
      conversationId.value = undefined;
      messages.value = [];
      return;
    }
    conversationId.value = id;
    loading.value = true;
    try {
      const stored = await api.listMessages(id);
      messages.value = mapStored(stored);
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : 'No se pudo cargar el chat';
      messages.value = [];
    } finally {
      loading.value = false;
    }
  }

  async function send(text: string): Promise<SendResult> {
    const trimmed = text.trim();
    if (!trimmed || loading.value) {
      return { conversationId: conversationId.value };
    }

    error.value = null;
    messages.value.push({
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
    });
    loading.value = true;

    try {
      const result = await sendChatMessage(trimmed, conversationId.value);
      conversationId.value = result.conversationId;
      messages.value.push({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: result.reply,
      });
      return {
        conversationId: result.conversationId,
        reply: result.reply,
      };
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : 'Error al enviar el mensaje';
      messages.value.push({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Hubo un error al procesar tu mensaje. Intenta de nuevo.',
      });
      return { conversationId: conversationId.value };
    } finally {
      loading.value = false;
    }
  }

  return {
    messages,
    conversationId,
    loading,
    error,
    send,
    loadConversation,
  };
}
