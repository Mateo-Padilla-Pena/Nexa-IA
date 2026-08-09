import { z } from 'zod';
import { ApiHttpClient } from '../../infrastructure/api-http.client';
import { ITool } from '../tool.interface';

const schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).optional(),
  notes: z.string().nullable().optional(),
  remindAt: z.string().optional(),
  status: z.enum(['PENDING', 'SENT', 'CANCELLED']).optional(),
});

type Input = z.infer<typeof schema>;

export function createRemindersUpdateTool(
  api: ApiHttpClient,
): ITool<Input, unknown> {
  return {
    name: 'reminders.update',
    description:
      'Update an existing reminder by id (title, notes, remindAt, status).',
    schema,
    execute: ({ id, ...body }) => api.patch(`/reminders/${id}`, body),
  };
}
