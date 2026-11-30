import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = resolve(process.argv[2] || join(root, '../harbor-markdown'));
await mkdir(join(root, 'vendor/harbor'), { recursive: true });
await mkdir(join(root, 'public/fonts'), { recursive: true });
await mkdir(join(root, 'licenses'), { recursive: true });
const files = [];
for (const name of ['HampeSans-Regular', 'HampeSans-Bold', 'HampeMono-Regular', 'HampeMono-Bold']) {
  files.push([`fonts/${name}.woff2`, `public/fonts/${name}.woff2`]);
}
files.push(
  ['vendor/harbor/palettes.mjs', 'vendor/harbor/palettes.mjs'],
  ['themes/harbor-light.json', 'vendor/harbor/harbor-light.json'],
  ['themes/harbor-dark.json', 'vendor/harbor/harbor-dark.json'],
  ['licenses/Harbor-MIT.txt', 'licenses/Harbor-MIT.txt'],
);
for (const [from, to] of files) await cp(join(source, from), join(root, to));
await cp(join(source, 'licenses/fonts'), join(root, 'licenses/fonts'), { recursive: true });
const upstream = JSON.parse(await readFile(join(source, 'assets/sources.json'), 'utf8'));
const manifest = {
  description: 'Local snapshots; normal builds do not read sibling projects.',
  hampe: upstream.hampe,
  harbor: upstream.harbor,
  files: await Promise.all(files.map(async ([, path]) => ({
    path,
    sha256: createHash('sha256').update(await readFile(join(root, path))).digest('hex'),
  }))),
};
await mkdir(join(root, 'assets'), { recursive: true });
await writeFile(join(root, 'assets/sources.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Copied ${files.length} font/theme assets and font licenses.`);
