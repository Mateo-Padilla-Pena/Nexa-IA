<template>
  <div class="shell">
    <div
      v-if="sidebarOpen"
      class="backdrop"
      aria-hidden="true"
      @click="sidebarOpen = false"
    />
    <Sidebar
      :conversations="conversations"
      :loading="conversationsLoading"
      :active-id="activeChatId"
      :open="sidebarOpen"
      @close="sidebarOpen = false"
      @delete="onDeleteChat"
      @new-chat="onNewChat"
      @refresh="refreshConversations"
    />
    <div class="shell__main">
      <header class="topbar">
        <button
          class="icon-btn"
          type="button"
          aria-label="Abrir menú"
          @click="sidebarOpen = true"
        >
          ☰
        </button>
        <h1 class="topbar__title">{{ pageTitle }}</h1>
      </header>
      <main class="content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Sidebar from './Sidebar.vue';
import { useConversations } from '../../composables/useConversations';

const route = useRoute();
const router = useRouter();
const sidebarOpen = ref(false);

const {
  conversations,
  loading: conversationsLoading,
  refresh: refreshConversations,
  remove,
} = useConversations();

const activeChatId = computed(() => {
  if (route.name === 'chat-id' && typeof route.params.id === 'string') {
    return route.params.id;
  }
  return undefined;
});

const pageTitle = computed(() => {
  if (route.name === 'tasks') return 'Tareas';
  if (route.name === 'reminders') return 'Recordatorios';
  if (activeChatId.value) {
    const chat = conversations.value.find((c) => c.id === activeChatId.value);
    return chat?.title || 'Chat';
  }
  return 'Nuevo chat';
});

watch(
  () => route.fullPath,
  () => {
    if (route.name === 'chat' || route.name === 'chat-id') {
      void refreshConversations();
    }
  },
);

async function onDeleteChat(id: string) {
  await remove(id);
  if (activeChatId.value === id) {
    await router.push('/');
  }
}

function onNewChat() {
  void router.push('/');
}
</script>

<style scoped>
.shell {
  display: flex;
  height: 100%;
  background: var(--bg);
}

.shell__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  height: var(--header-height);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--border);
  background: rgba(33, 33, 33, 0.85);
  backdrop-filter: blur(10px);
}

.topbar__title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icon-btn {
  display: none;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  color: var(--text-muted);
}

.icon-btn:hover {
  background: var(--bg-hover);
  color: var(--text);
}

.content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.backdrop {
  display: none;
}

@media (max-width: 900px) {
  .icon-btn {
    display: inline-flex;
  }

  .backdrop {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
    z-index: 30;
  }
}
</style>
