const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3010';

async function request<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed (${response.status})`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}

export type TaskStatus = 'PENDING' | 'DONE' | 'CANCELLED';
export type ReminderStatus = 'PENDING' | 'SENT' | 'CANCELLED';

export interface Conversation {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  notes: string | null;
  remindAt: string;
  status: ReminderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StoredMessage {
  id: string;
  conversationId: string;
  role: 'USER' | 'ASSISTANT' | 'SYSTEM' | 'TOOL';
  content: string;
  toolName: string | null;
  toolCallId: string | null;
  createdAt: string;
}

export const api = {
  listConversations: () => request<Conversation[]>('/conversations'),
  deleteConversation: (id: string) =>
    request<Conversation>(`/conversations/${id}`, { method: 'DELETE' }),
  listMessages: (id: string) =>
    request<StoredMessage[]>(`/conversations/${id}/messages`),

  listTasks: (status?: TaskStatus) =>
    request<Task[]>(status ? `/tasks?status=${status}` : '/tasks'),
  createTask: (body: { title: string; description?: string; dueAt?: string }) =>
    request<Task>('/tasks', { method: 'POST', body: JSON.stringify(body) }),
  updateTask: (
    id: string,
    body: Partial<{
      title: string;
      description: string | null;
      status: TaskStatus;
      dueAt: string | null;
    }>,
  ) =>
    request<Task>(`/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteTask: (id: string) =>
    request<Task>(`/tasks/${id}`, { method: 'DELETE' }),

  listReminders: (status?: ReminderStatus) =>
    request<Reminder[]>(
      status ? `/reminders?status=${status}` : '/reminders',
    ),
  createReminder: (body: {
    title: string;
    notes?: string;
    remindAt: string;
  }) =>
    request<Reminder>('/reminders', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateReminder: (
    id: string,
    body: Partial<{
      title: string;
      notes: string | null;
      remindAt: string;
      status: ReminderStatus;
    }>,
  ) =>
    request<Reminder>(`/reminders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteReminder: (id: string) =>
    request<Reminder>(`/reminders/${id}`, { method: 'DELETE' }),
};
