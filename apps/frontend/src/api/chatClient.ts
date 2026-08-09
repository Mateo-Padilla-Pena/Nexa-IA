const CORE_URL = import.meta.env.VITE_CORE_URL ?? 'http://localhost:3011';

export interface ChatResponse {
  conversationId: string;
  reply: string;
}

export async function sendChatMessage(
  message: string,
  conversationId?: string,
): Promise<ChatResponse> {
  const response = await fetch(`${CORE_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, conversationId }),
  });

  if (!response.ok) {
    const text = await response.text();
    let detail = text || `Chat failed (${response.status})`;
    try {
      const parsed = JSON.parse(text) as { message?: string };
      if (parsed.message) detail = parsed.message;
    } catch {
      // keep raw text
    }
    throw new Error(detail);
  }

  return response.json() as Promise<ChatResponse>;
}
