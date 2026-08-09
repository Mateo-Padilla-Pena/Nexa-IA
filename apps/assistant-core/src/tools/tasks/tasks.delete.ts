import { z } from 'zod';
import { ApiHttpClient } from '../../infrastructure/api-http.client';
import { ITool } from '../tool.interface';

const schema = z.object({
  id: z.string().min(1),
});

type Input = z.infer<typeof schema>;

export function createTasksDeleteTool(api: ApiHttpClient): ITool<Input, unknown> {
  return {
    name: 'tasks.delete',
    description: 'Delete a personal task by id.',
    schema,
    execute: (input) => api.delete(`/tasks/${input.id}`),
  };
}
