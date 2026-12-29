import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'spt-pack-'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const run = (command, args, cwd = root) =>
  execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
try {
  run(npm, ['run', 'build']);
  const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
  const preview = JSON.parse(
    run(npm, ['pack', '--dry-run', '--json', '--ignore-scripts']),
  );
  const files = preview[0].files.map((file) => file.path);
  for (const required of ['dist/index.js', 'package.json', 'LICENSE'])
    if (!files.includes(required)) throw new Error(`Missing ${required}`);
  const packed = JSON.parse(
    run(npm, [
      'pack',
      '--json',
      '--ignore-scripts',
      '--pack-destination',
      temp,
    ]),
  );
  writeFileSync(join(temp, 'package.json'), '{"private":true}');
  run(
    npm,
    [
      'install',
      '--ignore-scripts',
      '--offline',
      join(temp, packed[0].filename),
    ],
    temp,
  );
  const binary = join(
    temp,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'spt.cmd' : 'spt',
  );
  if (!run(binary, ['--help'], temp).includes('Usage: spt'))
    throw new Error('Missing help');
  if (run(binary, ['--version'], temp).trim() !== version)
    throw new Error('Version mismatch');
  const prefix = join(temp, 'prefix');
  execFileSync(npm, ['link', '--ignore-scripts'], {
    cwd: root,
    env: { ...process.env, npm_config_prefix: prefix },
    stdio: 'pipe',
  });
  const linked = join(prefix, 'bin', 'spt');
  if (
    process.platform !== 'win32' &&
    run(linked, ['--version']).trim() !== version
  )
    throw new Error('Linked version mismatch');
  console.log(`Packed and linked CLI verified. Files: ${files.join(', ')}`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
