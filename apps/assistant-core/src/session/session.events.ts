import {
  DialogueState,
  SessionEvent,
  SessionUxState,
  createIdleDialogueState,
} from '@nexa/shared';

export function nowIso(): string {
  return new Date().toISOString();
}

export function event(
  type: SessionEvent['type'],
  partial: Omit<SessionEvent, 'type' | 'at'> = {},
): SessionEvent {
  return { type, at: nowIso(), ...partial };
}

export function stateEvent(
  state: SessionUxState,
  label?: string,
): SessionEvent {
  return event('session.state', { state, label });
}

export function resetDialogue(conversationId: string): DialogueState {
  return createIdleDialogueState(conversationId);
}

export function touch(state: DialogueState): DialogueState {
  return { ...state, updatedAt: nowIso() };
}
