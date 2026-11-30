import { mkdir, writeFile, cp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createEngine, readLetters, root, modes } from '../lib/engine.mjs';
import identity from '../halyard.config.mjs';
import { build } from 'esbuild';

export async function buildProject(engine) {
  const output = join(root, 'dist');
  await mkdir(output, { recursive: true });
  await rm(join(output, 'letters'), { recursive: true, force: true });
  await mkdir(join(output, 'letters'), { recursive: true });
  await cp(join(root, 'public'), output, { recursive: true });
  await cp(join(root, 'preview'), output, { recursive: true });
  await build({
    entryPoints: [join(root, 'preview/render-worker.js')],
    outfile: join(output, 'render-worker.js'),
    bundle: true, platform: 'browser', format: 'esm', target: 'es2022', minify: true,
    legalComments: 'linked',
  });
  await writeFile(join(output, '.nojekyll'), '');
  await cp(join(root, 'licenses'), join(output, 'licenses'), { recursive: true });
  await cp(join(root, 'LICENSE'), join(output, 'LICENSE'));
  await cp(join(root, 'UPSTREAM-NOTICES.md'), join(output, 'UPSTREAM-NOTICES.md'));
  const catalog = { name: identity.name, fontBaseUrl: identity.fontBaseUrl, letters: [] };
  for (const letter of await readLetters()) {
    const variants = {};
    for (const mode of modes) {
      variants[mode] = await engine.render(letter, mode);
      await writeFile(join(output, 'letters', `${letter.id}-${mode}.html`), variants[mode].html);
      await writeFile(join(output, 'letters', `${letter.id}-${mode}.txt`), variants[mode].plaintext);
      console.log(`${letter.id}-${mode}.html  ${(variants[mode].bytes / 1024).toFixed(1)} KiB`);
    }
    catalog.letters.push({ ...letter, variants });
  }
  await writeFile(join(output, 'catalog.json'), JSON.stringify(catalog));
  return catalog;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const engine = await createEngine();
  try { await buildProject(engine); }
  finally { await engine.close(); }
}
