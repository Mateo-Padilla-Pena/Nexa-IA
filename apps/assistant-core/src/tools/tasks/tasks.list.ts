import { z } from 'zod';
import { ApiHttpClient } from '../../infrastructure/api-http.client';
import { ITool } from '../tool.interface';

const schema = z.object({
  status: z.enum(['PENDING', 'DONE', 'CANCELLED']).optional(),
});

type Input = z.infer<typeof schema>;

export function createTasksListTool(api: ApiHttpClient): ITool<Input, unknown> {
  return {
    name: 'tasks.list',
    description: 'List personal tasks, optionally filtered by status.',
    schema,
    execute: (input) => api.get('/tasks', { status: input.status }),
  };
}
