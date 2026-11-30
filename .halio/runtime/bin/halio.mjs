#!/usr/bin/env node
import { readFile, writeFile, mkdir, access, realpath, rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { normalizeConfig, DEFAULT_CONFIG, renderSet } from '../src/core.mjs';
import { fetchState } from '../src/data.mjs';
import { consumerFiles, updateWorkflow } from '../src/template.mjs';

const PACKAGE = fileURLToPath(new URL('../', import.meta.url));
const RUNTIME_FILES = ['package.json', 'LICENSE', 'bin/halio.mjs', 'src/core.mjs', 'src/data.mjs', 'src/template.mjs'];
const HELP = `Halio badges — ocean-blue, logo-free README badges

Node.js 22+. No npm dependencies or hosted badge service required.

  node bin/halio.mjs init --project /path/to/repo --repo owner/repo
    --workflow ci.yml --workflow-name CI [--npm package] [--name HL]
    [--message "open source"] [--branch main] [--output .badges] [--offline]
  node bin/halio.mjs generate --config .halio/config.json [--offline]
  node bin/halio.mjs validate --config .halio/config.json

init writes a self-contained template without overwriting existing files.
generate reads current GitHub/npm data unless --offline is selected.
--offline marks dynamic values unavailable; it never fabricates a passing build.
GITHUB_TOKEN is optional for public repos; use it for private repos/API quotas.
No token is written into the configuration or SVGs.
`;

async function readRuntime() {
  return Object.fromEntries(await Promise.all(RUNTIME_FILES.map(async file => [file, await readFile(path.join(PACKAGE, file), 'utf8')])));
}

async function assertSafe(root, relative) {
  const target = path.resolve(root, relative);
  if (target === root || !target.startsWith(root + path.sep)) throw new Error(`Output escapes project: ${relative}`);
  let current = target;
  while (true) {
    try {
      const actual = await realpath(current);
      if (actual !== root && !actual.startsWith(root + path.sep)) throw new Error(`Output follows a symlink outside project: ${relative}`);
      break;
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
      current = path.dirname(current);
    }
  }
  return target;
}

async function writeGenerated(root, files) {
  for (const [relative, content] of Object.entries(files)) {
    const target = await assertSafe(root, relative);
    let old;
    try { old = await readFile(target, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (old === content) continue;
    await mkdir(path.dirname(target), { recursive: true });
    const temp = `${target}.halio-${process.pid}.tmp`;
    try { await writeFile(temp, content, { flag: 'wx' }); await rename(temp, target); }
    finally { await rm(temp, { force: true }); }
  }
}

async function main() {
  const command = process.argv[2];
  if (!command || command === '--help' || command === 'help') { console.log(HELP); return; }
  const { values: args } = parseArgs({ args: process.argv.slice(3), options: {
    project: { type: 'string' }, config: { type: 'string' }, repo: { type: 'string' }, workflow: { type: 'string' }, 'workflow-name': { type: 'string' }, npm: { type: 'string' }, name: { type: 'string' }, message: { type: 'string' }, branch: { type: 'string' }, output: { type: 'string' }, offline: { type: 'boolean' }, help: { type: 'boolean' },
  } });
  if (args.help) { console.log(HELP); return; }
  if (!['init', 'generate', 'validate'].includes(command)) throw new Error(`Unknown command: ${command}`);
  if (command === 'init') {
    let c = args.config ? JSON.parse(await readFile(path.resolve(args.config), 'utf8')) : structuredClone(DEFAULT_CONFIG);
    c.github = { ...DEFAULT_CONFIG.github, ...c.github };
    c.signature = { ...DEFAULT_CONFIG.signature, ...c.signature };
    c.npm = { ...DEFAULT_CONFIG.npm, ...c.npm };
    for (const [key, field] of [['repo', 'repository'], ['workflow', 'workflow'], ['workflow-name', 'workflowName'], ['branch', 'branch']]) if (args[key] !== undefined) c.github[field] = args[key];
    if (args.npm !== undefined) c.npm.package = args.npm;
    if (args.name !== undefined) c.signature.name = args.name;
    if (args.message !== undefined) c.signature.message = args.message;
    if (args.output !== undefined) c.outputDir = args.output;
    c = normalizeConfig(c);
    if (c.github.repository === 'owner/repo') throw new Error('Supply --repo owner/repo or a configuration containing your repository.');
    const requested = path.resolve(args.project ?? '.');
    await mkdir(requested, { recursive: true });
    const root = await realpath(requested);
    const state = args.offline ? {} : await fetchState(c, { token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '' });
    const files = consumerFiles(c, state, await readRuntime());
    const targets = await Promise.all(Object.keys(files).map(file => assertSafe(root, file)));
    const conflicts = [];
    for (const target of targets) { try { await access(target); conflicts.push(path.relative(root, target)); } catch (e) { if (e.code !== 'ENOENT') throw e; } }
    if (conflicts.length) throw new Error(`Existing files were preserved. Resolve these conflicts first: ${conflicts.join(', ')}`);
    await writeGenerated(root, files);
    console.log(`Created ${Object.keys(files).length} files in ${root}. Paste HALIO-BADGES.md into your README, commit, and run the Halio badges workflow.`);
    for (const warning of state.warnings ?? []) console.warn(warning);
    return;
  }
  const configPath = path.resolve(args.config ?? '.halio/config.json');
  const c = normalizeConfig(JSON.parse(await readFile(configPath, 'utf8')));
  if (command === 'validate') { console.log('Configuration is valid.'); return; }
  // .halio/config.json lives one level below the consumer project root.
  const root = await realpath(path.basename(path.dirname(configPath)) === '.halio' ? path.dirname(path.dirname(configPath)) : path.dirname(configPath));
  const state = args.offline ? {} : await fetchState(c, { token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '' });
  const result = renderSet(c, state);
  const files = Object.fromEntries(Object.entries(result.files).map(([name, content]) => [`${c.outputDir}/${name}`, content]));
  if (path.basename(path.dirname(configPath)) === '.halio') files['.github/workflows/halio-badges.yml'] = updateWorkflow(c);
  files[`${c.outputDir}/status.json`] = JSON.stringify({ build: state.build ?? { value: 'unavailable', status: 'unavailable' }, ...(c.npm.package ? { npm: state.npm ?? { value: 'unavailable', status: 'unavailable' } } : {}) }, null, 2) + '\n';
  await writeGenerated(root, files);
  console.log(`Generated ${result.badges.length} badges in both themes at ${path.join(root, c.outputDir)}.`);
  for (const warning of state.warnings ?? []) console.warn(warning);
}

main().catch(error => { console.error(`Halio: ${error.message}`); process.exitCode = 1; });
