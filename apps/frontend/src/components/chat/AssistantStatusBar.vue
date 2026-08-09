<template>
  <div class="status" :data-state="state" role="status" aria-live="polite">
    <span class="status__dot" aria-hidden="true" />
    <span class="status__label">{{ label }}</span>
  </div>
</template>

<script setup lang="ts">
import type { SessionUxState } from '@nexa/shared';

defineProps<{
  state: SessionUxState;
  label: string;
}>();
</script>

<style scoped>
.status {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 820px;
  margin: 0 auto;
  padding: 6px var(--space-4) 0;
  font-size: 0.78rem;
  color: var(--text-muted);
  min-height: 28px;
}

.status__dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--text-faint);
  flex-shrink: 0;
}

.status[data-state='Listening'] .status__dot {
  background: #34d399;
  animation: pulse 1.2s ease-in-out infinite;
}

.status[data-state='Thinking'] .status__dot,
.status[data-state='ExecutingTool'] .status__dot {
  background: #fbbf24;
  animation: pulse 1s ease-in-out infinite;
}

.status[data-state='Speaking'] .status__dot {
  background: #60a5fa;
  animation: pulse 0.9s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.45;
    transform: scale(0.9);
  }
  50% {
    opacity: 1;
    transform: scale(1.15);
  }
}
</style>
