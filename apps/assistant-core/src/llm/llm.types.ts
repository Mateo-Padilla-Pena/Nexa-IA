export type JsonSchema = Record<string, unknown>;

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: JsonSchema;
}

export type LlmRole = 'system' | 'user' | 'assistant' | 'tool';

export interface LlmToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface LlmMessage {
  role: LlmRole;
  content: string | null;
  tool_calls?: LlmToolCall[];
  tool_name?: string;
  tool_call_id?: string;
}

export interface LlmChatRequest {
  messages: LlmMessage[];
  tools: ToolDefinition[];
}

export interface LlmChatResponse {
  message: LlmMessage;
  finishReason: 'stop' | 'tool_calls';
}

export interface ILlmClient {
  chat(request: LlmChatRequest): Promise<LlmChatResponse>;
  /** Optional token stream; implementations may fall back to chat(). */
  chatStream?(
    request: LlmChatRequest,
    onDelta: (delta: string) => void,
  ): Promise<LlmChatResponse>;
}

export const LLM_CLIENT = Symbol('LLM_CLIENT');
