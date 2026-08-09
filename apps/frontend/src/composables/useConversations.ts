import { onMounted, ref } from 'vue';
import { api, Conversation } from '../api/apiClient';

const conversations = ref<Conversation[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);

export function useConversations() {
  async function refresh() {
    loading.value = true;
    error.value = null;
    try {
      conversations.value = await api.listConversations();
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : 'No se pudieron cargar los chats';
    } finally {
      loading.value = false;
    }
  }

  async function remove(id: string) {
    await api.deleteConversation(id);
    conversations.value = conversations.value.filter((c) => c.id !== id);
  }

  onMounted(() => {
    if (conversations.value.length === 0 && !loading.value) {
      void refresh();
    }
  });

  return {
    conversations,
    loading,
    error,
    refresh,
    remove,
  };
}
