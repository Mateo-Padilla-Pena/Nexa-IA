<template>
  <section class="chat">
    <MessageList :messages="messages" :loading="uxState === 'Thinking'" />
    <AssistantStatusBar :state="uxState" :label="statusLabel" />
    <p v-if="displayError" class="error" role="alert">{{ displayError }}</p>
    <ChatComposer
      :disabled="composerDisabled"
      :mic-disabled="micDisabled"
      :recording="recording"
      @send="onSendText"
      @toggle-mic="onToggleMic"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MessageList from '../components/chat/MessageList.vue';
import ChatComposer from '../components/chat/ChatComposer.vue';
import AssistantStatusBar from '../components/chat/AssistantStatusBar.vue';
import { useChat } from '../composables/useChat';
import { useConversations } from '../composables/useConversations';
import { useVadRecorder } from '../composables/useVadRecorder';
import { useTtsPlayback } from '../composables/useTtsPlayback';
import { useSessionController } from '../composables/useSessionController';

const route = useRoute();
const router = useRouter();
const { messages, conversationId, loadConversation } = useChat();
const { refresh } = useConversations();
const { recording, error: micError, start, stop } = useVadRecorder();
const { playIfEnabled, stop: stopAudio, playing } = useTtsPlayback();

const {
  uxState,
  statusLabel,
  error: sessionError,
  busy,
  sendText,
  sendVoiceBlob,
  setListening,
} = useSessionController({
  messages,
  conversationId,
  playAudio: playIfEnabled,
  stopAudio,
  isAudioPlaying: playing,
  onConversationId: (id) => {
    void refresh();
    if (route.params.id !== id) {
      void router.replace(`/chat/${id}`);
    }
  },
});

const voiceError = ref<string | null>(null);

const composerDisabled = computed(
  () => busy.value && uxState.value !== 'Listening',
);
const micDisabled = computed(
  () =>
    uxState.value === 'Thinking' ||
    uxState.value === 'ExecutingTool',
);
const displayError = computed(
  () => voiceError.value || micError.value || sessionError.value,
);

watch(
  () => route.params.id,
  (id) => {
    void loadConversation(typeof id === 'string' ? id : undefined);
  },
  { immediate: true },
);

async function onSendText(text: string) {
  voiceError.value = null;
  await sendText(text);
  await refresh();
}

async function onToggleMic() {
  if (micDisabled.value) return;
  voiceError.value = null;

  if (!recording.value) {
    try {
      setListening(true);
      await start();
    } catch {
      setListening(false);
    }
    return;
  }

  const blob = await stop();
  setListening(false);
  if (!blob || blob.size < 64) {
    voiceError.value = 'No se capturó audio. Intenta de nuevo.';
    return;
  }

  try {
    await sendVoiceBlob(blob);
    await refresh();
  } catch (err) {
    voiceError.value =
      err instanceof Error ? err.message : 'Error en el flujo de voz';
  }
}
</script>

<style scoped>
.chat {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.error {
  max-width: 820px;
  margin: 0 auto var(--space-2);
  padding: 0 var(--space-4);
  color: #fca5a5;
  font-size: 0.85rem;
}
</style>
