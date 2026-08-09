import { IsOptional, IsString, MinLength } from 'class-validator';

export class SessionTurnDto {
  @IsString()
  @MinLength(1)
  text!: string;

  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsOptional()
  @IsString()
  clientSessionId?: string;
}
