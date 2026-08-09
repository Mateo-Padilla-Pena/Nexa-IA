import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatRequestDto } from './dto/chat.dto';

@Controller()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('chat')
  chat(@Body() dto: ChatRequestDto) {
    return this.chatService.chat(dto);
  }

  @Get('conversations/:id/messages')
  listMessages(@Param('id') id: string) {
    return this.chatService.listMessages(id);
  }
}
