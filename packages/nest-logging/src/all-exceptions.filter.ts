import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import chalk from 'chalk';
import { appTag, methodColor, section, statusColor, timestamp } from './colors';

@Catch()
export class PrettyExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  constructor(private readonly appName: string) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    const message =
      typeof exceptionResponse === 'string'
        ? exceptionResponse
        : exceptionResponse &&
            typeof exceptionResponse === 'object' &&
            'message' in exceptionResponse
          ? (exceptionResponse as { message: string | string[] }).message
          : exception instanceof Error
            ? exception.message
            : 'Internal server error';

    const stack = exception instanceof Error ? exception.stack : undefined;

    this.logger.error(section('ERROR'));
    this.logger.error(
      [
        timestamp(),
        appTag(this.appName),
        methodColor(request.method),
        statusColor(status),
        chalk.white(request.originalUrl),
      ].join(' '),
    );
    this.logger.error(
      `${chalk.red.bold('message')}  ${chalk.white(
        Array.isArray(message) ? message.join(' | ') : message,
      )}`,
    );

    if (request.body && Object.keys(request.body as object).length > 0) {
      this.logger.error(
        `${chalk.red.bold('body')}     ${chalk.gray(
          JSON.stringify(request.body),
        )}`,
      );
    }

    if (stack && status >= 500) {
      this.logger.error(chalk.dim(stack));
    }

    this.logger.error(chalk.dim('─'.repeat(48)));

    response.status(status).json(
      typeof exceptionResponse === 'object' && exceptionResponse !== null
        ? exceptionResponse
        : {
            statusCode: status,
            message,
            path: request.originalUrl,
            timestamp: new Date().toISOString(),
          },
    );
  }
}
