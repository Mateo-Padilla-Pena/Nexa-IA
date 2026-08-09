import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import chalk from 'chalk';
import {
  appTag,
  durationColor,
  methodColor,
  statusColor,
  timestamp,
} from './colors';

@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  constructor(private readonly appName: string) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();
    const { method, originalUrl } = req;

    res.on('finish', () => {
      const ms = Date.now() - start;
      const status = res.statusCode;
      const line = [
        timestamp(),
        appTag(this.appName),
        methodColor(method),
        statusColor(status),
        durationColor(ms),
        chalk.white(originalUrl),
      ].join(' ');

      if (status >= 500) {
        this.logger.error(line);
      } else if (status >= 400) {
        this.logger.warn(line);
      } else {
        this.logger.log(line);
      }
    });

    next();
  }
}

export function createRequestLoggingMiddleware(appName: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const middleware = new RequestLoggingMiddleware(appName);
    middleware.use(req, res, next);
  };
}
