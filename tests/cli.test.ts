import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const cli = 'dist/index.js';
const run = (...args: string[]) =>
  spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
describe('CLI', () => {
  it.each([[], ['--help'], ['-h']])('shows help for %j', (...args) => {
    const result = run(...args);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Usage: spt');
    expect(result.stderr).toBe('');
  });
  it.each(['--version', '-V'])('shows the package version for %s', (flag) => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
      version: string;
    };
    const result = run(flag);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(pkg.version);
    expect(result.stderr).toBe('');
  });
  it.each(['--unknown', 'init'])('rejects invalid input %s', (arg) => {
    const result = run(arg);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('error:');
  });
});
