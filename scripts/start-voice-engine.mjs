import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engineDir = join(root, 'apps', 'voice', 'engine');
const isWin = process.platform === 'win32';
const venvPython = isWin
  ? join(engineDir, '.venv', 'Scripts', 'python.exe')
  : join(engineDir, '.venv', 'bin', 'python');
const venvPip = isWin
  ? join(engineDir, '.venv', 'Scripts', 'pip.exe')
  : join(engineDir, '.venv', 'bin', 'pip');
const depsMarker = join(engineDir, '.venv', '.deps-ok');
const tempRoot = isWin ? 'D:\\tmp\\nexa-voice' : join(engineDir, '.tmp');
const pipCache = isWin ? 'D:\\tmp\\nexa-pip-cache' : join(engineDir, '.pip-cache');

function engineEnv() {
  mkdirSync(tempRoot, { recursive: true });
  mkdirSync(pipCache, { recursive: true });
  const hfHome = isWin ? 'D:\\tmp\\nexa-hf' : join(engineDir, '.hf');
  mkdirSync(hfHome, { recursive: true });
  return {
    ...process.env,
    TEMP: tempRoot,
    TMP: tempRoot,
    TMPDIR: tempRoot,
    PIP_CACHE_DIR: pipCache,
    HF_HOME: hfHome,
    HUGGINGFACE_HUB_CACHE: join(hfHome, 'hub'),
    TRANSFORMERS_CACHE: join(hfHome, 'transformers'),
  };
}

function run(command, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: engineDir,
      stdio: 'inherit',
      env: engineEnv(),
      shell: false,
      ...opts,
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with ${code}`));
    });
  });
}

function tryVersion(command, args = ['--version']) {
  try {
    const out = execFileSync(command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const text = String(out).trim();
    if (!/^Python 3\.\d+/i.test(text)) {
      return null;
    }
    return { command, args: [], version: text };
  } catch {
    return null;
  }
}

function findWindowsPython() {
  const local = process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local');
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const candidates = [
    'D:\\Tools\\Python312\\python.exe',
    'D:\\Tools\\Python313\\python.exe',
    join(local, 'Programs', 'Python', 'Python313', 'python.exe'),
    join(local, 'Programs', 'Python', 'Python312', 'python.exe'),
    join(local, 'Programs', 'Python', 'Python311', 'python.exe'),
    join(local, 'Programs', 'Python', 'Python310', 'python.exe'),
    join(programFiles, 'Python313', 'python.exe'),
    join(programFiles, 'Python312', 'python.exe'),
    join(programFiles, 'Python311', 'python.exe'),
  ];

  for (const path of candidates) {
    if (!existsSync(path)) continue;
    const found = tryVersion(path);
    if (found) return { command: path, args: [], version: found.version };
  }

  try {
    const out = execFileSync('py', ['-3', '--version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const text = String(out).trim();
    if (/^Python 3\.\d+/i.test(text)) {
      return { command: 'py', args: ['-3'], version: text };
    }
  } catch {
    // ignore
  }

  return null;
}

function findPython() {
  if (isWin) return findWindowsPython();
  for (const cmd of ['python3', 'python']) {
    const found = tryVersion(cmd);
    if (found) return { command: cmd, args: [], version: found.version };
  }
  return null;
}

function printInstallHelp() {
  console.error(`
[voice-engine] No se encontró Python 3 real en este PC.

Instala Python 3.12+ (preferible en D: si C: está lleno):
  https://www.python.org/downloads/

Luego:
  npm run dev:voice-engine
`);
}

async function ensureVenv(python) {
  const needsRecreate =
    !existsSync(venvPython) || !existsSync(depsMarker);

  if (needsRecreate && existsSync(join(engineDir, '.venv'))) {
    console.log('[voice-engine] Resetting incomplete venv…');
    rmSync(join(engineDir, '.venv'), { recursive: true, force: true });
  }

  if (!existsSync(venvPython)) {
    console.log(`[voice-engine] Using ${python.version} (${python.command})`);
    console.log('[voice-engine] Creating Python venv…');
    await run(python.command, [...python.args, '-m', 'venv', '.venv']);
  }

  if (!existsSync(depsMarker)) {
    console.log(
      '[voice-engine] Installing requirements (TEMP/cache en D:, puede tardar)…',
    );
    await run(venvPython, [
      '-m',
      'pip',
      'install',
      '--upgrade',
      'pip',
      'setuptools',
      'wheel',
    ]);
    await run(venvPython, ['-m', 'pip', 'install', '-r', 'requirements.txt']);
    writeFileSync(depsMarker, new Date().toISOString());
  }
}

async function main() {
  const python = findPython();
  if (!python) {
    printInstallHelp();
    process.exit(1);
  }

  await ensureVenv(python);

  if (isWin) {
    try {
      execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          `$p = Get-NetTCPConnection -LocalPort 3013 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique; foreach ($i in $p) { Stop-Process -Id $i -Force -ErrorAction SilentlyContinue }`,
        ],
        { stdio: 'ignore' },
      );
    } catch {
      // ignore; uvicorn will report bind errors if still occupied
    }
  }

  console.log('[voice-engine] Starting uvicorn on :3013');
  await run(venvPython, [
    '-m',
    'uvicorn',
    'main:app',
    '--host',
    '127.0.0.1',
    '--port',
    '3013',
  ]);
}

main().catch((err) => {
  console.error('[voice-engine]', err.message);
  process.exit(1);
});
