import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const children = [
  spawn(process.execPath, ['--watch', resolve(rootDir, 'backend/server.js')], {
    cwd: rootDir,
    stdio: 'inherit',
  }),
  spawn(process.execPath, [resolve(rootDir, 'frontend/node_modules/vite/bin/vite.js')], {
    cwd: resolve(rootDir, 'frontend'),
    stdio: 'inherit',
  }),
];

function shutdown(signal) {
  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const child of children) {
  child.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown('SIGTERM');
      process.exitCode = code;
    }
  });
}
