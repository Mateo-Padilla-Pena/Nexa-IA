<template>
  <button
    class="mic"
    type="button"
    :class="{ 'mic--recording': recording }"
    :disabled="disabled"
    :aria-pressed="recording"
    :aria-label="recording ? 'Detener grabación' : 'Grabar mensaje de voz'"
    @click="$emit('toggle')"
  >
    <span class="mic__dot" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
defineProps<{
  recording: boolean;
  disabled?: boolean;
}>();

defineEmits<{
  toggle: [];
}>();
</script>

<style scoped>
.mic {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: transparent;
  color: var(--text-muted);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: background var(--transition), border-color var(--transition),
    color var(--transition);
}

.mic:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text);
}

.mic:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.mic__dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: currentColor;
}

.mic--recording {
  border-color: rgba(239, 68, 68, 0.55);
  color: #fca5a5;
  background: var(--danger-soft);
  animation: pulseMic 1.1s ease-in-out infinite;
}

.mic--recording .mic__dot {
  background: #ef4444;
}

@keyframes pulseMic {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.25);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(239, 68, 68, 0);
  }
}
</style>
