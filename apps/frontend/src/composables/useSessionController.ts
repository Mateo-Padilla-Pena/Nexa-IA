import { computed, onBeforeUnmount, ref, type Ref } from 'vue';
import type {
  DialogueState,
  SessionEvent,
  SessionUxState,
  TurnResultDto,
} from '@nexa/shared';
import { sessionTurn } from '../api/sessionClient';
import {
  synthesizeSpeech,
  synthesizeSpeechStream,
  transcribeAudio,
} from '../api/voiceClient';
import type { ChatMessage } from './useChat';

export interface SessionControllerOptions {
  messages: Ref<ChatMessage[]>;
  conversationId: Ref<string | undefined>;
  playAudio: (blob: Blob) => Promise<void>;
  stopAudio: () => void;
  isAudioPlaying: Ref<boolean>;
  onConversationId?: (id: string) => void;
  /** Prefer progressive PCM TTS when available. */
  preferStreamTts?: boolean;
}

export function useSessionController(options: SessionControllerOptions) {
  const uxState = ref<SessionUxState>('Idle');
  const statusLabel = ref('Listo');
  const error = ref<string | null>(null);
  const dialogueState = ref<DialogueState | null>(null);
  const busy = computed(
    () =>
      uxState.value === 'Thinking' ||
      uxState.value === 'ExecutingTool' ||
      uxState.value === 'Speaking',
  );

  function applyEvent(ev: SessionEvent) {
    if (ev.state) {
      uxState.value = ev.state;
    }
    if (ev.label) {
      statusLabel.value = ev.label;
    } else if (ev.type === 'session.state' && ev.state) {
      statusLabel.value = labelFor(ev.state);
    }
    if (ev.dialogueState) {
      dialogueState.value = ev.dialogueState;
    }
    if (ev.type === 'error' && ev.message) {
      error.value = ev.message;
    }
    if (ev.type === 'assistant.delta' && ev.delta) {
      // progressive text: update last assistant bubble or create one
      const last = options.messages.value[options.messages.value.length - 1];
      if (last?.role === 'assistant' && last.id.startsWith('stream-')) {
        last.content = ev.delta;
      } else {
        options.messages.value.push({
          id: `stream-${Date.now()}`,
          role: 'assistant',
          content: ev.delta,
        });
      }
    }
  }

  function labelFor(state: SessionUxState): string {
    switch (state) {
      case 'Listening':
        return 'Escuchando…';
      case 'Thinking':
        return 'Pensando…';
      case 'ExecutingTool':
        return 'Ejecutando acción…';
      case 'Speaking':
        return 'Respondiendo…';
      default:
        return 'Listo';
    }
  }

  async function runTurn(text: string, speak: boolean): Promise<TurnResultDto | null> {
    const trimmed = text.trim();
    if (!trimmed) return null;

    error.value = null;
    options.messages.value.push({
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
    });

    uxState.value = 'Thinking';
    statusLabel.value = 'Pensando…';

    try {
      // Non-stream turn is more reliable; apply returned events for UX.
      const result = await sessionTurn(
        trimmed,
        options.conversationId.value,
      );
      for (const ev of result.events ?? []) {
        applyEvent(ev);
      }

      options.conversationId.value = result.conversationId;
      options.onConversationId?.(result.conversationId);
      dialogueState.value = result.dialogueState;

      // Ensure final assistant message is present (replace stream bubble)
      const last = options.messages.value[options.messages.value.length - 1];
      if (last?.role === 'assistant' && last.id.startsWith('stream-')) {
        last.id = crypto.randomUUID();
        last.content = result.reply;
      } else if (last?.role !== 'assistant' || last.content !== result.reply) {
        options.messages.value.push({
          id: crypto.randomUUID(),
          role: 'assistant',
          content: result.reply,
        });
      }

      if (speak && result.reply) {
        uxState.value = 'Speaking';
        statusLabel.value = 'Respondiendo…';
        try {
          if (options.preferStreamTts !== false) {
            try {
              await synthesizeSpeechStream(result.reply);
            } catch {
              const audio = await synthesizeSpeech(result.reply);
              await options.playAudio(audio);
            }
          } else {
            const audio = await synthesizeSpeech(result.reply);
            await options.playAudio(audio);
          }
        } catch (err) {
          error.value =
            err instanceof Error
              ? `Respuesta lista, pero falló el audio: ${err.message}`
              : 'Respuesta lista, pero falló el audio';
        }
      }

      uxState.value = 'Idle';
      statusLabel.value = 'Listo';
      return result;
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : 'Error en el turno de sesión';
      options.messages.value.push({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Hubo un error al procesar tu mensaje. Intenta de nuevo.',
      });
      uxState.value = 'Idle';
      statusLabel.value = 'Listo';
      return null;
    }
  }

  async function sendText(text: string) {
    return runTurn(text, false);
  }

  async function sendVoiceBlob(blob: Blob) {
    uxState.value = 'Thinking';
    statusLabel.value = 'Transcribiendo…';
    const text = await transcribeAudio(blob);
    if (!text) {
      error.value = 'No se entendió el audio. Prueba otra vez.';
      uxState.value = 'Idle';
      statusLabel.value = 'Listo';
      return null;
    }
    return runTurn(text, true);
  }

  function setListening(active: boolean) {
    if (active) {
      // Barge-in: stop speaking if user starts listening
      if (options.isAudioPlaying.value || uxState.value === 'Speaking') {
        options.stopAudio();
      }
      uxState.value = 'Listening';
      statusLabel.value = 'Escuchando…';
    } else if (uxState.value === 'Listening') {
      uxState.value = 'Idle';
      statusLabel.value = 'Listo';
    }
  }

  function interrupt() {
    options.stopAudio();
    uxState.value = 'Idle';
    statusLabel.value = 'Interrumpido';
  }

  onBeforeUnmount(() => {
    interrupt();
  });

  return {
    uxState,
    statusLabel,
    error,
    dialogueState,
    busy,
    sendText,
    sendVoiceBlob,
    setListening,
    interrupt,
    applyEvent,
  };
}
