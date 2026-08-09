<template>
  <aside class="sidebar" :class="{ 'sidebar--open': open }">
    <div class="sidebar__top">
      <RouterLink class="brand" to="/" @click="emit('close')">
        <span class="brand__mark">N</span>
        <span class="brand__name">Nexa</span>
      </RouterLink>
      <button class="icon-btn" type="button" aria-label="Cerrar menú" @click="emit('close')">
        ✕
      </button>
    </div>

    <RouterLink class="new-chat" to="/" @click="onNewChat">
      <span aria-hidden="true">＋</span>
      Nuevo chat
    </RouterLink>

    <nav class="nav-section" aria-label="Módulos">
      <p class="nav-label">Módulos</p>
      <RouterLink
        class="nav-item"
        to="/tasks"
        active-class="nav-item--active"
        @click="emit('close')"
      >
        <span class="nav-item__icon" aria-hidden="true">T</span>
        Tareas
      </RouterLink>
      <RouterLink
        class="nav-item"
        to="/reminders"
        active-class="nav-item--active"
        @click="emit('close')"
      >
        <span class="nav-item__icon" aria-hidden="true">R</span>
        Recordatorios
      </RouterLink>
    </nav>

    <div class="chats">
      <p class="nav-label">Chats</p>
      <div v-if="loading" class="muted">Cargando…</div>
      <div v-else-if="conversations.length === 0" class="muted">
        Aún no hay conversaciones.
      </div>
      <ul v-else class="chat-list">
        <li v-for="chat in conversations" :key="chat.id">
          <RouterLink
            class="chat-item"
            :class="{ 'chat-item--active': chat.id === activeId }"
            :to="`/chat/${chat.id}`"
            @click="emit('close')"
          >
            <span class="chat-item__title">
              {{ chat.title || 'Nueva conversación' }}
            </span>
            <button
              class="chat-item__delete"
              type="button"
              aria-label="Eliminar chat"
              @click.prevent.stop="onDelete(chat.id)"
            >
              ⌫
            </button>
          </RouterLink>
        </li>
      </ul>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { Conversation } from '../../api/apiClient';

defineProps<{
  conversations: Conversation[];
  loading: boolean;
  activeId?: string;
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
  delete: [id: string];
  refresh: [];
  newChat: [];
}>();

function onNewChat() {
  emit('newChat');
  emit('close');
}

function onDelete(id: string) {
  emit('delete', id);
}
</script>

<style scoped>
.sidebar {
  width: var(--sidebar-width);
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: var(--space-4);
  gap: var(--space-4);
  flex-shrink: 0;
}

.sidebar__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.sidebar__top .icon-btn {
  display: none;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.brand__mark {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--accent);
  color: #04140f;
  display: grid;
  place-items: center;
  font-size: 0.9rem;
  font-weight: 700;
}

.brand__name {
  font-size: 1.05rem;
}

.new-chat {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 10px 12px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: transparent;
  transition: background var(--transition), border-color var(--transition);
}

.new-chat:hover {
  background: var(--bg-hover);
  border-color: #525252;
}

.nav-section,
.chats {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.chats {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.nav-label {
  margin: var(--space-2) 0 var(--space-1);
  padding: 0 var(--space-2);
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-faint);
}

.nav-item,
.chat-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  transition: background var(--transition), color var(--transition);
}

.nav-item:hover,
.chat-item:hover {
  background: var(--bg-hover);
  color: var(--text);
}

.nav-item--active,
.chat-item--active {
  background: var(--bg-active);
  color: var(--text);
}

.nav-item__icon {
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 6px;
  display: grid;
  place-items: center;
  font-size: 0.7rem;
  font-weight: 700;
  background: var(--bg-active);
  color: var(--text-muted);
}

.chat-list {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  flex: 1;
}

.chat-item {
  justify-content: space-between;
}

.chat-item__title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  font-size: 0.92rem;
}

.chat-item__delete {
  opacity: 0;
  color: var(--text-faint);
  padding: 2px 6px;
  border-radius: 6px;
  transition: opacity var(--transition), background var(--transition), color var(--transition);
}

.chat-item:hover .chat-item__delete,
.chat-item:focus-within .chat-item__delete {
  opacity: 1;
}

.chat-item__delete:hover {
  background: var(--danger-soft);
  color: var(--danger);
}

.muted {
  color: var(--text-faint);
  font-size: 0.85rem;
  padding: var(--space-2);
}

@media (max-width: 900px) {
  .sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 40;
    transform: translateX(-105%);
    transition: transform var(--transition);
    box-shadow: var(--shadow-soft);
  }

  .sidebar--open {
    transform: translateX(0);
  }

  .sidebar__top .icon-btn {
    display: inline-flex;
    width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    color: var(--text-muted);
  }

  .sidebar__top .icon-btn:hover {
    background: var(--bg-hover);
    color: var(--text);
  }
}
</style>
