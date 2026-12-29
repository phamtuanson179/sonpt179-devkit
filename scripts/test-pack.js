import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'spt-pack-'));
const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error('Run this script using npm run test:pack');
const run = (command, args, cwd = root, env = process.env) =>
  execFileSync(command, args, {
    env,
    windowsVerbatimArguments:
      process.platform === 'win32' &&
      command === (process.env.ComSpec || 'cmd.exe'),
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
const npm = (args, cwd = root, env = process.env) =>
  run(process.execPath, [npmCli, ...args], cwd, env);
const runBin = (binary, args, cwd = root) =>
  process.platform === 'win32'
    ? run(
        process.env.ComSpec || 'cmd.exe',
        ['/d', '/s', '/c', `""${binary}" ${args.join(' ')}"`],
        cwd,
      )
    : run(binary, args, cwd);
try {
  npm(['run', 'build']);
  const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
  const preview = JSON.parse(
    npm(['pack', '--dry-run', '--json', '--ignore-scripts']),
  );
  const files = preview[0].files.map((file) => file.path);
  for (const required of ['dist/index.js', 'package.json', 'LICENSE'])
    if (!files.includes(required)) throw new Error(`Missing ${required}`);
  const packed = JSON.parse(
    npm(['pack', '--json', '--ignore-scripts', '--pack-destination', temp]),
  );
  writeFileSync(join(temp, 'package.json'), '{"private":true}');
  npm(['install', '--ignore-scripts', join(temp, packed[0].filename)], temp);
  const binary = join(
    temp,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'spt.cmd' : 'spt',
  );
  if (!runBin(binary, ['--help'], temp).includes('Usage: spt'))
    throw new Error('Missing help');
  if (runBin(binary, ['--version'], temp).trim() !== version)
    throw new Error('Version mismatch');
  const prefix = join(temp, 'prefix');
  npm(['link', '--ignore-scripts'], root, {
    ...process.env,
    npm_config_prefix: prefix,
  });
  const linked =
    process.platform === 'win32'
      ? join(prefix, 'spt.cmd')
      : join(prefix, 'bin', 'spt');
  if (!runBin(linked, ['--help']).includes('Usage: spt'))
    throw new Error('Linked help missing');
  if (runBin(linked, ['--version']).trim() !== version)
    throw new Error('Linked version mismatch');
  console.log(`Packed and linked CLI verified. Files: ${files.join(', ')}`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
