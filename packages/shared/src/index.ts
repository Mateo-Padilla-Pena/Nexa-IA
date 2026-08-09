export type TaskStatus = 'PENDING' | 'DONE' | 'CANCELLED';
export type ReminderStatus = 'PENDING' | 'SENT' | 'CANCELLED';
export type MessageRole = 'USER' | 'ASSISTANT' | 'SYSTEM' | 'TOOL';

export interface TaskDto {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReminderDto {
  id: string;
  title: string;
  notes: string | null;
  remindAt: string;
  status: ReminderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MessageDto {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  toolName: string | null;
  toolCallId: string | null;
  createdAt: string;
}

export interface ConversationDto {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatRequestDto {
  conversationId?: string;
  message: string;
}

export interface ChatResponseDto {
  conversationId: string;
  reply: string;
}

/** Dialogue phase owned by ConversationManager (not the LLM). */
export type DialoguePhase =
  | 'idle'
  | 'collecting_slots'
  | 'ready_to_execute'
  | 'awaiting_confirmation';

export type ToolExecutionState =
  | 'idle'
  | 'running'
  | 'succeeded'
  | 'failed';

/** Structured conversation state — source of truth for multi-turn slot filling. */
export interface DialogueState {
  conversationId: string;
  phase: DialoguePhase;
  currentIntent: string | null;
  pendingTool: string | null;
  collectedArguments: Record<string, unknown>;
  missingArguments: string[];
  lastUserMessage: string | null;
  lastAssistantMessage: string | null;
  toolExecutionState: ToolExecutionState;
  lastToolError?: string;
  updatedAt: string;
}

/** Client-owned UX states for natural conversation feedback. */
export type SessionUxState =
  | 'Idle'
  | 'Listening'
  | 'Thinking'
  | 'ExecutingTool'
  | 'Speaking';

export type SessionEventType =
  | 'session.state'
  | 'tool.started'
  | 'tool.finished'
  | 'assistant.delta'
  | 'assistant.final'
  | 'dialogue.updated'
  | 'error';

export interface SessionEvent {
  type: SessionEventType;
  at: string;
  /** Hint for UI status (Thinking, ExecutingTool, …). */
  state?: SessionUxState;
  toolName?: string;
  label?: string;
  delta?: string;
  reply?: string;
  dialogueState?: DialogueState;
  message?: string;
}

export interface TurnRequestDto {
  conversationId?: string;
  text: string;
  clientSessionId?: string;
}

export interface TurnResultDto {
  conversationId: string;
  reply: string;
  dialogueState: DialogueState;
  events: SessionEvent[];
}

export function createIdleDialogueState(
  conversationId: string,
): DialogueState {
  return {
    conversationId,
    phase: 'idle',
    currentIntent: null,
    pendingTool: null,
    collectedArguments: {},
    missingArguments: [],
    lastUserMessage: null,
    lastAssistantMessage: null,
    toolExecutionState: 'idle',
    updatedAt: new Date().toISOString(),
  };
}
