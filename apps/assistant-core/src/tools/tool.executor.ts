import { Injectable } from '@nestjs/common';
import { ToolRegistry } from './tool.registry';

export interface ToolExecutionResult {
  ok: boolean;
  result?: unknown;
  error?: string;
}

@Injectable()
export class ToolExecutor {
  constructor(private readonly registry: ToolRegistry) {}

  async execute(
    name: string,
    rawArgs: unknown,
  ): Promise<ToolExecutionResult> {
    const tool = this.registry.get(name);
    if (!tool) {
      return {
        ok: false,
        error: `Unknown tool: ${name}. Only registered tools may be used.`,
      };
    }

    const parsed = tool.schema.safeParse(rawArgs);
    if (!parsed.success) {
      return {
        ok: false,
        error: `Invalid arguments for ${name}: ${parsed.error.message}`,
      };
    }

    try {
      const result = await tool.execute(parsed.data);
      return { ok: true, result };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown tool execution error';
      return { ok: false, error: message };
    }
  }
}
