import { execFileSync, spawnSync } from 'node:child_process';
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
  });
  it.each(['--version', '-V'])('shows the package version for %s', (flag) => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
      version: string;
    };
    expect(
      execFileSync(process.execPath, [cli, flag], { encoding: 'utf8' }).trim(),
    ).toBe(pkg.version);
  });
  it.each(['--unknown', 'init'])('rejects invalid input %s', (arg) => {
    const result = run(arg);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('error:');
  });
});
