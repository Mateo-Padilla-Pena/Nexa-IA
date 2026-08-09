import { Injectable, NotFoundException } from '@nestjs/common';
import { Reminder, ReminderStatus } from '@prisma/client';
import { RemindersRepository } from './reminders.repository';
import { CreateReminderDto, UpdateReminderDto } from './dto/reminder.dto';

@Injectable()
export class RemindersService {
  constructor(private readonly remindersRepository: RemindersRepository) {}

  create(dto: CreateReminderDto): Promise<Reminder> {
    return this.remindersRepository.create({
      title: dto.title,
      notes: dto.notes,
      remindAt: new Date(dto.remindAt),
    });
  }

  list(status?: ReminderStatus): Promise<Reminder[]> {
    return this.remindersRepository.findMany(status);
  }

  async getById(id: string): Promise<Reminder> {
    const reminder = await this.remindersRepository.findById(id);
    if (!reminder) {
      throw new NotFoundException(`Reminder ${id} not found`);
    }
    return reminder;
  }

  async update(id: string, dto: UpdateReminderDto): Promise<Reminder> {
    await this.getById(id);
    return this.remindersRepository.update(id, {
      title: dto.title,
      notes: dto.notes === undefined ? undefined : dto.notes,
      status: dto.status,
      remindAt: dto.remindAt ? new Date(dto.remindAt) : undefined,
    });
  }

  async delete(id: string): Promise<Reminder> {
    await this.getById(id);
    return this.remindersRepository.delete(id);
  }
}
