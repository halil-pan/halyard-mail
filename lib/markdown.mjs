import { createHighlighter } from 'shiki';
import { readFile } from 'node:fs/promises';
import { languages, createMarkdownRendererFromHighlighter } from './markdown-core.mjs';

const light = JSON.parse(await readFile(new URL('../vendor/harbor/harbor-light.json', import.meta.url), 'utf8'));
const dark = JSON.parse(await readFile(new URL('../vendor/harbor/harbor-dark.json', import.meta.url), 'utf8'));

export async function createMarkdownRenderer() {
  const highlighter = await createHighlighter({ themes: [light, dark], langs: languages });
  return createMarkdownRendererFromHighlighter(highlighter, light, dark);
}
