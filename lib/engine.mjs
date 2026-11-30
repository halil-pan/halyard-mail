import { createMaizzle } from '@maizzle/framework';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createMarkdownRenderer } from './markdown.mjs';
import { emailStyles } from './styles.mjs';
import { renderClipboard } from './clipboard.mjs';
import identity from '../halyard.config.mjs';
import { letters } from '../content/index.mjs';
import { modes, validateDraft } from './draft.mjs';
export { modes, validateDraft } from './draft.mjs';

export const root = fileURLToPath(new URL('../', import.meta.url));

export async function readLetters() {
  return Promise.all(letters.map(async letter => ({
    ...letter,
    signature: letter.signature ?? identity.signature,
    markdown: await readFile(join(root, 'content', letter.file), 'utf8'),
  })));
}

export async function createEngine() {
  const markdown = await createMarkdownRenderer();
  const maizzle = await createMaizzle({
    root,
    css: { inline: { removeStyleTags: true }, purge: false },
    plaintext: true,
    html: { minify: false },
  });
  return {
    async render(draft, mode = 'auto') {
      if (!modes.includes(mode)) throw new Error('未知的主题模式。');
      const letter = validateDraft(draft);
      const body = markdown.render(letter.markdown, mode);
      const css = emailStyles(mode, body.darkCss);
      const rendered = await maizzle.render(join(root, 'emails/letter.vue'), {
        props: {
          letter,
          identity,
          mode,
          bodyHtml: body.html,
          baseCss: css.base,
          embeddedCss: css.embedded,
        },
      });
      return {
        html: rendered.html,
        clipboard: Object.fromEntries((mode === 'auto' ? ['light', 'dark'] : [mode]).map(theme => [theme,
          renderClipboard(letter, theme === mode ? body.html : markdown.render(letter.markdown, theme).html, theme),
        ])),
        plaintext: rendered.plaintext || '',
        bytes: Buffer.byteLength(rendered.html),
        mode,
      };
    },
    async close() { markdown.close(); await maizzle.close(); },
  };
}
