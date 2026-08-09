<template>
  <div
    class="bubble"
    :class="message.role === 'user' ? 'bubble--user' : 'bubble--assistant'"
  >
    <div class="bubble__avatar" aria-hidden="true">
      {{ message.role === 'user' ? 'Tú' : 'N' }}
    </div>
    <div class="bubble__body">
      <div class="bubble__role">
        {{ message.role === 'user' ? 'Tú' : 'Nexa' }}
      </div>
      <div class="bubble__content">{{ message.content }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ChatMessage } from '../../composables/useChat';

defineProps<{
  message: ChatMessage;
}>();
</script>

<style scoped>
.bubble {
  display: flex;
  gap: var(--space-3);
  max-width: 820px;
  width: 100%;
  margin: 0 auto var(--space-5);
  animation: fadeIn 200ms ease;
}

.bubble__avatar {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  font-size: 0.7rem;
  font-weight: 700;
  flex-shrink: 0;
  margin-top: 2px;
}

.bubble--user .bubble__avatar {
  background: #3f3f46;
  color: #f4f4f5;
}

.bubble--assistant .bubble__avatar {
  background: var(--accent);
  color: #04140f;
}

.bubble__role {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.bubble__content {
  white-space: pre-wrap;
  line-height: 1.65;
  color: var(--text);
  font-size: 0.98rem;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
