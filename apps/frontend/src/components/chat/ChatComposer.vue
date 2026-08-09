<template>
  <form class="composer" @submit.prevent="onSubmit">
    <div class="composer__box">
      <MicButton
        :recording="!!recording"
        :disabled="!!micDisabled"
        @toggle="onMicToggle"
      />
      <label class="sr-only" for="chat-input">Mensaje</label>
      <textarea
        id="chat-input"
        ref="inputEl"
        v-model="draft"
        rows="1"
        :disabled="disabled || recording"
        :placeholder="
          recording
            ? 'Grabando… pulsa el micrófono para detener y enviar'
            : 'Escribe un mensaje…'
        "
        @keydown.enter.exact.prevent="onSubmit"
        @input="autoGrow"
      />
      <button
        class="send"
        type="submit"
        :disabled="disabled || recording || !draft.trim()"
        aria-label="Enviar"
      >
        ↑
      </button>
    </div>
    <p class="hint">
      {{
        recording
          ? 'Grabando — pulsa otra vez el micrófono para detener y enviar'
          : 'Enter para enviar · Micrófono para activar/desactivar voz'
      }}
    </p>
  </form>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue';
import MicButton from './MicButton.vue';

const props = defineProps<{
  disabled?: boolean;
  micDisabled?: boolean;
  recording?: boolean;
}>();

const emit = defineEmits<{
  send: [message: string];
  toggleMic: [];
}>();

const draft = ref('');
const inputEl = ref<HTMLTextAreaElement | null>(null);

function onSubmit() {
  const value = draft.value.trim();
  if (!value || props.disabled || props.recording) return;
  emit('send', value);
  draft.value = '';
  void nextTick(() => {
    if (inputEl.value) {
      inputEl.value.style.height = 'auto';
    }
  });
}

function onMicToggle() {
  if (props.micDisabled) return;
  emit('toggleMic');
}

function autoGrow() {
  const el = inputEl.value;
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
}
</script>

<style scoped>
.composer {
  padding: var(--space-3) var(--space-4) var(--space-5);
  background: linear-gradient(to top, var(--bg) 70%, transparent);
}

.composer__box {
  max-width: 820px;
  margin: 0 auto;
  display: flex;
  align-items: flex-end;
  gap: var(--space-2);
  padding: 10px 12px;
  background: var(--bg-input);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
  transition: border-color var(--transition);
}

.composer__box:focus-within {
  border-color: #666;
}

textarea {
  flex: 1;
  resize: none;
  border: none;
  outline: none;
  background: transparent;
  min-height: 24px;
  max-height: 160px;
  padding: 6px 4px;
  line-height: 1.45;
  color: var(--text);
}

textarea::placeholder {
  color: var(--text-faint);
}

.send {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background: var(--accent);
  color: #04140f;
  font-weight: 700;
  flex-shrink: 0;
  transition: background var(--transition), opacity var(--transition);
}

.send:hover:not(:disabled) {
  background: var(--accent-hover);
}

.send:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.hint {
  max-width: 820px;
  margin: 8px auto 0;
  text-align: center;
  font-size: 0.72rem;
  color: var(--text-faint);
}
</style>
