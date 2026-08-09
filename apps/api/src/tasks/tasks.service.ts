import { Injectable, NotFoundException } from '@nestjs/common';
import { Task, TaskStatus } from '@prisma/client';
import { TasksRepository } from './tasks.repository';
import { CreateTaskDto, UpdateTaskDto } from './dto/task.dto';

@Injectable()
export class TasksService {
  constructor(private readonly tasksRepository: TasksRepository) {}

  create(dto: CreateTaskDto): Promise<Task> {
    return this.tasksRepository.create({
      title: dto.title,
      description: dto.description,
      dueAt: dto.dueAt ? new Date(dto.dueAt) : undefined,
    });
  }

  list(status?: TaskStatus): Promise<Task[]> {
    return this.tasksRepository.findMany(status);
  }

  async getById(id: string): Promise<Task> {
    const task = await this.tasksRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`Task ${id} not found`);
    }
    return task;
  }

  async update(id: string, dto: UpdateTaskDto): Promise<Task> {
    await this.getById(id);
    return this.tasksRepository.update(id, {
      title: dto.title,
      description: dto.description === undefined ? undefined : dto.description,
      status: dto.status,
      dueAt:
        dto.dueAt === undefined
          ? undefined
          : dto.dueAt === null
            ? null
            : new Date(dto.dueAt),
    });
  }

  async delete(id: string): Promise<Task> {
    await this.getById(id);
    return this.tasksRepository.delete(id);
  }
}
