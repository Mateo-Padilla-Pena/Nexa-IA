import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(__dirname, '../.env') });

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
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

  app.use(createRequestLoggingMiddleware('api'));
  app.useGlobalFilters(new PrettyExceptionFilter('api'));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.enableCors();

  const port = Number(process.env.API_PORT ?? 3010);
  await app.listen(port);
  logBootstrap('api', port);
}

bootstrap();
