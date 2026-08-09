import { z } from 'zod';
import { ApiHttpClient } from '../../infrastructure/api-http.client';
import { ITool } from '../tool.interface';

const schema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  dueAt: z.string().optional(),
});

type Input = z.infer<typeof schema>;

export function createTasksCreateTool(api: ApiHttpClient): ITool<Input, unknown> {
  return {
    name: 'tasks.create',
    description:
      'Create a personal task with a title and optional description and due date (ISO 8601).',
    schema,
    execute: (input) => api.post('/tasks', input),
  };
}
