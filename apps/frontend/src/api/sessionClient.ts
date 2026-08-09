import type { SessionEvent, TurnResultDto } from '@nexa/shared';

const CORE_URL = import.meta.env.VITE_CORE_URL ?? 'http://localhost:3011';

export async function sessionTurn(
  text: string,
  conversationId?: string,
): Promise<TurnResultDto> {
  const controller = new AbortController();
  const timeoutMs = 120_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${CORE_URL}/session/turn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, conversationId }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const raw = await response.text();
      let detail = raw || `Session turn failed (${response.status})`;
      try {
        const parsed = JSON.parse(raw) as { message?: string };
        if (parsed.message) detail = parsed.message;
      } catch {
        // keep
      }
      throw new Error(detail);
    }

    return response.json() as Promise<TurnResultDto>;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(
        'Nexa tardó demasiado en responder. Revisa que Ollama esté activo.',
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** Consume POST /session/turn/stream SSE-style events. */
export async function sessionTurnStream(
  text: string,
  conversationId: string | undefined,
  onEvent: (ev: SessionEvent) => void,
): Promise<TurnResultDto> {
  const response = await fetch(`${CORE_URL}/session/turn/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, conversationId }),
  });

  if (!response.ok || !response.body) {
    const raw = await response.text();
    throw new Error(raw || `Session stream failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let result: TurnResultDto | null = null;
  let eventName = 'message';

  const flushBlock = (block: string) => {
    const lines = block.split('\n');
    let data = '';
    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        data += line.slice(5).trim();
      }
    }
    if (!data) return;
    try {
      const parsed = JSON.parse(data) as SessionEvent & TurnResultDto & {
        type?: string;
      };
      if (eventName === 'turn.result') {
        result = parsed as TurnResultDto;
      } else {
        onEvent(parsed as SessionEvent);
      }
    } catch {
      // ignore
    }
    eventName = 'message';
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';
    for (const part of parts) flushBlock(part);
  }
  if (buffer.trim()) flushBlock(buffer);

  if (!result) {
    throw new Error('Stream ended without turn.result');
  }
  return result;
}

export function openSessionSocket(): WebSocket {
  const wsUrl = CORE_URL.replace(/^http/, 'ws') + '/session/ws';
  return new WebSocket(wsUrl);
}
