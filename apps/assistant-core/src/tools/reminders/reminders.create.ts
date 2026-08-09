import { z } from 'zod';
import { ApiHttpClient } from '../../infrastructure/api-http.client';
import { ITool } from '../tool.interface';

const schema = z.object({
  title: z.string().min(1),
  notes: z.string().optional(),
  remindAt: z.string().min(1),
});

type Input = z.infer<typeof schema>;

export function createRemindersCreateTool(
  api: ApiHttpClient,
): ITool<Input, unknown> {
  return {
    name: 'reminders.create',
    description:
      'Create a reminder with a title, optional notes, and remindAt datetime (ISO 8601).',
    schema,
    execute: (input) => api.post('/reminders', input),
  };
}
