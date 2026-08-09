import { z } from 'zod';
import { ApiHttpClient } from '../../infrastructure/api-http.client';
import { ITool } from '../tool.interface';

const schema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  status: z.enum(['PENDING', 'DONE', 'CANCELLED']).optional(),
  dueAt: z.string().nullable().optional(),
});

type Input = z.infer<typeof schema>;

export function createTasksUpdateTool(api: ApiHttpClient): ITool<Input, unknown> {
  return {
    name: 'tasks.update',
    description: 'Update an existing task by id (title, description, status, dueAt).',
    schema,
    execute: ({ id, ...body }) => api.patch(`/tasks/${id}`, body),
  };
}
