import { Injectable } from '@nestjs/common';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { ITool } from './tool.interface';
import { ToolDefinition } from '../llm/llm.types';

@Injectable()
export class ToolRegistry {
  private readonly tools = new Map<string, ITool>();

  register(tool: ITool): void {
    this.tools.set(tool.name, tool);
  }

  registerAll(tools: ITool[]): void {
    for (const tool of tools) {
      this.register(tool);
    }
  }

  get(name: string): ITool | undefined {
    return this.tools.get(name);
  }

  list(): ITool[] {
    return Array.from(this.tools.values());
  }

  listDefinitions(): ToolDefinition[] {
    return this.list().map((tool) => {
      const jsonSchema = zodToJsonSchema(tool.schema as never, {
        $refStrategy: 'none',
      }) as Record<string, unknown>;

      const { $schema, ...parameters } = jsonSchema;

      return {
        name: tool.name,
        description: tool.description,
        parameters,
      };
    });
  }
}
