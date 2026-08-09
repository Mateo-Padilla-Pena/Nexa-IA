import { IsObject } from 'class-validator';

export class UpsertDialogueSessionDto {
  @IsObject()
  state!: Record<string, unknown>;
}
