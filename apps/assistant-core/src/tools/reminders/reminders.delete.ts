import { z } from 'zod';
import { ApiHttpClient } from '../../infrastructure/api-http.client';
import { ITool } from '../tool.interface';

const schema = z.object({
  id: z.string().min(1),
});

type Input = z.infer<typeof schema>;

export function createRemindersDeleteTool(
  api: ApiHttpClient,
): ITool<Input, unknown> {
  return {
    name: 'reminders.delete',
    description: 'Delete a personal reminder by id.',
    schema,
    execute: (input) => api.delete(`/reminders/${input.id}`),
  };
}
