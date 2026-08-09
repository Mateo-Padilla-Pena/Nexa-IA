import { Injectable } from '@nestjs/common';
import { Prisma, Reminder, ReminderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RemindersRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.ReminderCreateInput): Promise<Reminder> {
    return this.prisma.reminder.create({ data });
  }

  findMany(status?: ReminderStatus): Promise<Reminder[]> {
    return this.prisma.reminder.findMany({
      where: status ? { status } : undefined,
      orderBy: { remindAt: 'asc' },
    });
  }

  findById(id: string): Promise<Reminder | null> {
    return this.prisma.reminder.findUnique({ where: { id } });
  }

  update(id: string, data: Prisma.ReminderUpdateInput): Promise<Reminder> {
    return this.prisma.reminder.update({ where: { id }, data });
  }

  delete(id: string): Promise<Reminder> {
    return this.prisma.reminder.delete({ where: { id } });
  }
}
