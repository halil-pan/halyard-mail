import { createHighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import typescript from 'shiki/langs/typescript.mjs';
import javascript from 'shiki/langs/javascript.mjs';
import json from 'shiki/langs/json.mjs';
import css from 'shiki/langs/css.mjs';
import html from 'shiki/langs/html.mjs';
import bash from 'shiki/langs/bash.mjs';
import markdown from 'shiki/langs/markdown.mjs';
import { load } from 'cheerio';
import light from '../vendor/harbor/harbor-light.json' with { type: 'json' };
import dark from '../vendor/harbor/harbor-dark.json' with { type: 'json' };
import { createMarkdownRendererFromHighlighter } from './markdown-core.mjs';
import { validateDraft, modes } from './draft.mjs';
import { renderClipboard } from './clipboard.mjs';
import { emailStyles } from './styles.mjs';
import { palettes } from '../vendor/harbor/palettes.mjs';

const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function automaticColors(fragment) {
  const colors = new Map();
  for (const [role, value] of Object.entries(palettes.light)) {
    if (typeof value === 'string' && !colors.has(value.toLowerCase())) colors.set(value.toLowerCase(), palettes.dark[role]);
  }
  const $ = load(fragment, null, false);
  const rules = new Map();
  $('[style]').each((_, element) => {
    const declarations = ($(element).attr('style') || '').split(';').flatMap(declaration => {
      const colon = declaration.indexOf(':');
      const property = declaration.slice(0, colon).trim();
      if (!/^(color|background-color|border(?:-(?:left|right|top|bottom|color))?)$/.test(property)) return [];
      const value = declaration.slice(colon + 1).trim();
      const alternate = value.replace(/#[\da-f]{6}\b/gi, color => colors.get(color.toLowerCase()) || color);
      return alternate === value ? [] : [`${property}:${alternate} !important;`];
    });
    if (!declarations.length) return;
    const rule = declarations.join('');
    if (!rules.has(rule)) rules.set(rule, `email-dark-${rules.size}`);
    $(element).addClass(rules.get(rule));
  });
  return {
    html: $.html(),
    css: `@media (prefers-color-scheme:dark){body{background-color:${palettes.dark.surface} !important;color:${palettes.dark.foreground} !important}${[...rules].map(([rule, name]) => `.${name}{${rule}}`).join('')}}`,
  };
}

function plaintext(letter, bodyHtml) {
  const $ = load(bodyHtml, null, false);
  $('a[href]').each((_, element) => {
    const item = $(element), href = item.attr('href');
    if (/^(https?:|mailto:)/i.test(href) && item.text() !== href) item.append(` (${href})`);
  });
  $('img').each((_, element) => $(element).replaceWith($(element).attr('alt') || ''));
  $('br').replaceWith('\n');
  $('li').prepend('• ');
  $('td,th').append('\t');
  $('p,h1,h2,h3,h4,h5,h6,pre,blockquote,li,tr,hr').append('\n\n');
  return [letter.title, letter.subtitle, $.text().replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(), letter.signature].filter(Boolean).join('\n\n');
}

export async function createBrowserEngine() {
  const highlighter = await createHighlighterCore({
    themes: [light, dark],
    langs: [typescript, javascript, json, css, html, bash, markdown],
    engine: createJavaScriptRegexEngine(),
  });
  const renderer = createMarkdownRendererFromHighlighter(highlighter, light, dark);
  return {
    render(draft, mode = 'auto') {
      if (!modes.includes(mode)) throw new Error('未知的主题模式。');
      const letter = validateDraft(draft);
      const themes = mode === 'auto' ? ['light', 'dark'] : [mode];
      const clipboard = {};
      let body;
      for (const theme of themes) {
        const rendered = renderer.render(letter.markdown, theme);
        body ||= rendered.html;
        clipboard[theme] = renderClipboard(letter, rendered.html, theme);
      }
      const theme = mode === 'dark' ? 'dark' : 'light';
      const fragment = mode === 'auto' ? automaticColors(clipboard.light) : { html: clipboard[theme], css: '' };
      const embedded = emailStyles(mode).embedded + '\n' + fragment.css;
      const document = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="${mode === 'auto' ? 'light dark' : `${mode} only`}"><meta name="supported-color-schemes" content="${mode === 'auto' ? 'light dark' : mode}"><title>${escape(letter.title)}</title><style>${embedded}</style></head><body style="margin:0;padding:24px 0;background-color:${palettes[theme].surface};color:${palettes[theme].foreground}">${fragment.html}</body></html>`;
      return { html: document, clipboard, plaintext: plaintext(letter, body), bytes: new TextEncoder().encode(document).length, mode };
    },
    close() { renderer.close(); },
  };
}
