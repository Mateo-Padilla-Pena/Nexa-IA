import chalk from 'chalk';

export function methodColor(method: string): string {
  const m = method.toUpperCase();
  switch (m) {
    case 'GET':
      return chalk.cyan.bold(m.padEnd(7));
    case 'POST':
      return chalk.green.bold(m.padEnd(7));
    case 'PUT':
    case 'PATCH':
      return chalk.yellow.bold(m.padEnd(7));
    case 'DELETE':
      return chalk.red.bold(m.padEnd(7));
    default:
      return chalk.white.bold(m.padEnd(7));
  }
}

export function statusColor(status: number): string {
  const label = String(status).padStart(3);
  if (status >= 500) return chalk.bgRed.white.bold(` ${label} `);
  if (status >= 400) return chalk.bgYellow.black.bold(` ${label} `);
  if (status >= 300) return chalk.bgCyan.black.bold(` ${label} `);
  return chalk.bgGreen.black.bold(` ${label} `);
}

export function durationColor(ms: number): string {
  const label = `${ms}ms`.padStart(7);
  if (ms >= 1000) return chalk.red(label);
  if (ms >= 300) return chalk.yellow(label);
  return chalk.gray(label);
}

export function timestamp(): string {
  return chalk.gray(new Date().toISOString().replace('T', ' ').slice(0, 19));
}

export function appTag(name: string): string {
  return chalk.magenta.bold(`[${name}]`);
}

export function section(title: string): string {
  return chalk.dim('─'.repeat(4)) + ' ' + chalk.white.bold(title) + ' ' + chalk.dim('─'.repeat(24));
}
