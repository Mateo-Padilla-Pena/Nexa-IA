import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { MessageRole } from '@prisma/client';

export class CreateConversationDto {
  @IsOptional()
  @IsString()
  title?: string;
}

export class CreateMessageDto {
  @IsEnum(MessageRole)
  role!: MessageRole;

  @IsString()
  @MinLength(1)
  content!: string;

  @IsOptional()
  @IsString()
  toolName?: string;

  @IsOptional()
  @IsString()
  toolCallId?: string;
}
