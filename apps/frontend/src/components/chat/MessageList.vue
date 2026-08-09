<template>
  <div ref="listEl" class="message-list">
    <div v-if="messages.length === 0 && !loading" class="empty">
      <h2>¿En qué puedo ayudarte?</h2>
      <p>Gestiona tareas y recordatorios con lenguaje natural.</p>
    </div>
    <MessageBubble
      v-for="message in messages"
      :key="message.id"
      :message="message"
    />
    <div v-if="loading" class="thinking" aria-live="polite">
      <span class="dot" /><span class="dot" /><span class="dot" />
      Nexa está pensando…
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import type { ChatMessage } from '../../composables/useChat';
import MessageBubble from './MessageBubble.vue';

const props = defineProps<{
  messages: ChatMessage[];
  loading: boolean;
}>();

const listEl = ref<HTMLElement | null>(null);

watch(
  () => [props.messages.length, props.loading],
  async () => {
    await nextTick();
    if (listEl.value) {
      listEl.value.scrollTop = listEl.value.scrollHeight;
    }
  },
);
</script>

<style scoped>
.message-list {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-6) var(--space-4) var(--space-4);
}

.empty {
  max-width: 520px;
  margin: 18vh auto 0;
  text-align: center;
}

.empty h2 {
  margin: 0 0 var(--space-2);
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 600;
  letter-spacing: -0.03em;
}

.empty p {
  margin: 0;
  color: var(--text-muted);
}

.thinking {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 820px;
  margin: 0 auto;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--text-faint);
  animation: pulse 1s infinite ease-in-out;
}

.dot:nth-child(2) {
  animation-delay: 0.15s;
}

.dot:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }
  50% {
    opacity: 1;
    transform: translateY(-2px);
  }
}
</style>
