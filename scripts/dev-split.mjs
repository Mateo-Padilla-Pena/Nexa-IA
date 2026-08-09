import { spawn, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { platform } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2] === 'app' ? 'app' : 'full';

const services =
  mode === 'app'
    ? [
        { name: 'api', script: 'dev:api' },
        { name: 'core', script: 'dev:core' },
        { name: 'web', script: 'dev:frontend' },
      ]
    : [
        { name: 'api', script: 'dev:api' },
        { name: 'core', script: 'dev:core' },
        { name: 'voice-engine', script: 'dev:voice-engine' },
        { name: 'voice', script: 'dev:voice' },
        { name: 'web', script: 'dev:frontend' },
      ];

function commandExists(cmd) {
  try {
    execSync(platform() === 'win32' ? `where ${cmd}` : `command -v ${cmd}`, {
      stdio: 'ignore',
    });
    return true;
  } catch {
    return false;
  }
}

function buildLogging() {
  console.log('[nexa] Building @nexa/nest-logging…');
  execSync('npm run build -w @nexa/nest-logging', {
    cwd: root,
    stdio: 'inherit',
    shell: true,
  });
}

function openWindowsTerminal() {
  const args = ['-w', '0'];
  for (const [index, service] of services.entries()) {
    if (index > 0) args.push(';');
    args.push(
      'new-tab',
      '--title',
      `nexa:${service.name}`,
      '-d',
      root,
      'cmd',
      '/k',
      `npm run ${service.script}`,
    );
  }

  console.log('[nexa] Opening Windows Terminal tabs…');
  const child = spawn('wt', args, {
    cwd: root,
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
  });
  child.unref();
}

function openCmdWindows() {
  console.log('[nexa] Opening separate cmd windows…');
  for (const service of services) {
    const child = spawn(
      'cmd.exe',
      [
        '/c',
        'start',
        `nexa:${service.name}`,
        'cmd.exe',
        '/k',
        `cd /d "${root}" && npm run ${service.script}`,
      ],
      {
        cwd: root,
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      },
    );
    child.unref();
  }
}

function openUnixTerminals() {
  if (commandExists('gnome-terminal')) {
    for (const service of services) {
      spawn(
        'gnome-terminal',
        ['--title', `nexa:${service.name}`, '--', 'bash', '-lc', `cd "${root}" && npm run ${service.script}; exec bash`],
        { detached: true, stdio: 'ignore' },
      ).unref();
    }
    return;
  }

  console.error(
    '[nexa] No supported terminal splitter found. Run services manually or install Windows Terminal / gnome-terminal.',
  );
  process.exit(1);
}

buildLogging();

if (platform() === 'win32') {
  if (commandExists('wt')) {
    openWindowsTerminal();
  } else {
    openCmdWindows();
  }
} else {
  openUnixTerminals();
}

console.log('[nexa] Launched:');
for (const service of services) {
  console.log(`  - nexa:${service.name}  →  npm run ${service.script}`);
}
console.log('[nexa] Frontend: http://localhost:8085');
