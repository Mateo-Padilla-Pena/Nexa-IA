import { z } from 'zod';
import { ApiHttpClient } from '../../infrastructure/api-http.client';
import { ITool } from '../tool.interface';

const schema = z.object({
  status: z.enum(['PENDING', 'SENT', 'CANCELLED']).optional(),
});

type Input = z.infer<typeof schema>;

export function createRemindersListTool(
  api: ApiHttpClient,
): ITool<Input, unknown> {
  return {
    name: 'reminders.list',
    description: 'List personal reminders, optionally filtered by status.',
    schema,
    execute: (input) => api.get('/reminders', { status: input.status }),
  };
}
