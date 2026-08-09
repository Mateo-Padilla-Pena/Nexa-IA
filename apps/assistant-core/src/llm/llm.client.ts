import { Injectable } from '@nestjs/common';
import {
  ILlmClient,
  LlmChatRequest,
  LlmChatResponse,
  LlmMessage,
  LlmToolCall,
  ToolDefinition,
} from './llm.types';

interface OllamaTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

interface OllamaChatResponse {
  message: {
    role: string;
    content?: string;
    tool_calls?: Array<{
      id?: string;
      function: {
        name: string;
        arguments: Record<string, unknown> | string;
      };
    }>;
  };
  done_reason?: string;
}

@Injectable()
export class OllamaClient implements ILlmClient {
  private readonly baseUrl =
    process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434';
  private readonly model = process.env.OLLAMA_MODEL ?? 'qwen3';
  /** Qwen3 thinking mode makes turns feel hung; disable unless overridden. */
  private readonly think =
    (process.env.OLLAMA_THINK ?? 'false').toLowerCase() === 'true';
  private readonly timeoutMs = Number(process.env.OLLAMA_TIMEOUT_MS ?? 90_000);

  private async fetchChat(body: Record<string, unknown>): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...body,
          think: this.think,
        }),
        signal: controller.signal,
      });
      return response;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(
          `Ollama timeout after ${this.timeoutMs}ms (model=${this.model})`,
        );
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async chat(request: LlmChatRequest): Promise<LlmChatResponse> {
    const response = await this.fetchChat({
      model: this.model,
      stream: false,
      messages: request.messages.map((m) => this.toOllamaMessage(m)),
      tools: request.tools.map((t) => this.toOllamaTool(t)),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Ollama error ${response.status}: ${body}`);
    }

    const data = (await response.json()) as OllamaChatResponse;
    const toolCalls = this.mapToolCalls(data.message.tool_calls);
    const message: LlmMessage = {
      role: 'assistant',
      content: data.message.content ?? null,
      tool_calls: toolCalls.length > 0 ? toolCalls : undefined,
    };

    return {
      message,
      finishReason: toolCalls.length > 0 ? 'tool_calls' : 'stop',
    };
  }

  async chatStream(
    request: LlmChatRequest,
    onDelta: (delta: string) => void,
  ): Promise<LlmChatResponse> {
    // Tool calls are unreliable with stream:true on many models — fall back.
    if (request.tools.length > 0) {
      return this.chat(request);
    }

    const response = await this.fetchChat({
      model: this.model,
      stream: true,
      messages: request.messages.map((m) => this.toOllamaMessage(m)),
    });

    if (!response.ok || !response.body) {
      const body = await response.text();
      throw new Error(`Ollama stream error ${response.status}: ${body}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let content = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const chunk = JSON.parse(trimmed) as {
            message?: { content?: string };
            done?: boolean;
          };
          const delta = chunk.message?.content ?? '';
          if (delta) {
            content += delta;
            onDelta(delta);
          }
        } catch {
          // ignore partial JSON
        }
      }
    }

    return {
      message: { role: 'assistant', content },
      finishReason: 'stop',
    };
  }

  private toOllamaTool(tool: ToolDefinition): OllamaTool {
    return {
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    };
  }

  private toOllamaMessage(message: LlmMessage): Record<string, unknown> {
    const payload: Record<string, unknown> = {
      role: message.role,
      content: message.content ?? '',
    };

    if (message.tool_calls?.length) {
      payload.tool_calls = message.tool_calls.map((tc) => ({
        id: tc.id,
        type: 'function',
        function: {
          name: tc.function.name,
          arguments:
            typeof tc.function.arguments === 'string'
              ? JSON.parse(tc.function.arguments || '{}')
              : tc.function.arguments,
        },
      }));
    }

    if (message.tool_name) {
      payload.tool_name = message.tool_name;
    }

    return payload;
  }

  private mapToolCalls(
    calls?: OllamaChatResponse['message']['tool_calls'],
  ): LlmToolCall[] {
    if (!calls?.length) {
      return [];
    }

    return calls.map((call, index) => {
      const args =
        typeof call.function.arguments === 'string'
          ? call.function.arguments
          : JSON.stringify(call.function.arguments ?? {});

      return {
        id: call.id ?? `call_${index}_${call.function.name}`,
        type: 'function',
        function: {
          name: call.function.name,
          arguments: args,
        },
      };
    });
  }
}
