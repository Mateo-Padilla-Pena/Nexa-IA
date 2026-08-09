import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { DialogueSessionsService } from './dialogue-sessions.service';
import { UpsertDialogueSessionDto } from './dto/dialogue-session.dto';

@Controller('conversations/:conversationId/dialogue-session')
export class DialogueSessionsController {
  constructor(
    private readonly dialogueSessionsService: DialogueSessionsService,
  ) {}

  @Get()
  get(@Param('conversationId') conversationId: string) {
    return this.dialogueSessionsService.getByConversationId(conversationId);
  }

  @Put()
  upsert(
    @Param('conversationId') conversationId: string,
    @Body() dto: UpsertDialogueSessionDto,
  ) {
    return this.dialogueSessionsService.upsert(conversationId, dto);
  }
}
