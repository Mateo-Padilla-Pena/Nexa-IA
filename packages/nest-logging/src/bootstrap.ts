import chalk from 'chalk';
import { appTag, timestamp } from './colors';

export function logBootstrap(appName: string, port: number, extra?: string): void {
  const url = `http://localhost:${port}`;
  console.log('');
  console.log(
    `${timestamp()} ${appTag(appName)} ${chalk.green.bold('ready')} ${chalk.white(url)}${
      extra ? ` ${chalk.gray(extra)}` : ''
    }`,
  );
  console.log(
    `${timestamp()} ${appTag(appName)} ${chalk.gray('request logging + error filter enabled')}`,
  );
  console.log('');
}
