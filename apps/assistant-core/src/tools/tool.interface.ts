import { z } from 'zod';

export interface ITool<TInput = unknown, TOutput = unknown> {
  name: string;
  description: string;
  schema: z.ZodType<TInput>;
  execute(input: TInput): Promise<TOutput>;
}

export const TOOLS = Symbol('TOOLS');
