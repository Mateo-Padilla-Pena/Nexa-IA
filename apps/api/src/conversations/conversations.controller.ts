import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import {
  CreateConversationDto,
  CreateMessageDto,
} from './dto/conversation.dto';

@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  create(@Body() dto: CreateConversationDto) {
    return this.conversationsService.create(dto);
  }

  @Get()
  list() {
    return this.conversationsService.list();
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.conversationsService.getById(id);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.conversationsService.delete(id);
  }

  @Get(':id/messages')
  listMessages(@Param('id') id: string) {
    return this.conversationsService.listMessages(id);
  }

  @Post(':id/messages')
  appendMessage(@Param('id') id: string, @Body() dto: CreateMessageDto) {
    return this.conversationsService.appendMessage(id, dto);
  }
}
