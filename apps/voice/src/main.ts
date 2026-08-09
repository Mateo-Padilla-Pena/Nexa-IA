import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(__dirname, '../.env') });

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { WsAdapter } from '@nestjs/platform-ws';
import {
  createRequestLoggingMiddleware,
  logBootstrap,
  PrettyExceptionFilter,
} from '@nexa/nest-logging';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  app.useWebSocketAdapter(new WsAdapter(app));
  app.use(createRequestLoggingMiddleware('voice'));
  app.useGlobalFilters(new PrettyExceptionFilter('voice'));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableCors({ origin: true });

  const port = Number(process.env.VOICE_PORT ?? 3012);
  await app.listen(port);
  logBootstrap('voice', port, 'STT+TTS gateway');
}

bootstrap();
