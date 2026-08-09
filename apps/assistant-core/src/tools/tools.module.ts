import { Module, OnModuleInit } from '@nestjs/common';
import { ApiHttpClient } from '../infrastructure/api-http.client';
import { ToolRegistry } from './tool.registry';
import { ToolExecutor } from './tool.executor';
import { createTasksCreateTool } from './tasks/tasks.create';
import { createTasksListTool } from './tasks/tasks.list';
import { createTasksUpdateTool } from './tasks/tasks.update';
import { createTasksDeleteTool } from './tasks/tasks.delete';
import { createRemindersCreateTool } from './reminders/reminders.create';
import { createRemindersListTool } from './reminders/reminders.list';
import { createRemindersUpdateTool } from './reminders/reminders.update';
import { createRemindersDeleteTool } from './reminders/reminders.delete';

@Module({
  providers: [ToolRegistry, ToolExecutor],
  exports: [ToolRegistry, ToolExecutor],
})
export class ToolsModule implements OnModuleInit {
  constructor(
    private readonly registry: ToolRegistry,
    private readonly api: ApiHttpClient,
  ) {}

  onModuleInit() {
    this.registry.registerAll([
      createTasksCreateTool(this.api),
      createTasksListTool(this.api),
      createTasksUpdateTool(this.api),
      createTasksDeleteTool(this.api),
      createRemindersCreateTool(this.api),
      createRemindersListTool(this.api),
      createRemindersUpdateTool(this.api),
      createRemindersDeleteTool(this.api),
    ]);
  }
}
