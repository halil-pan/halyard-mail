import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { load } from 'cheerio';
import { root, readLetters, validateDraft } from '../lib/engine.mjs';
import { createMarkdownRenderer } from '../lib/markdown.mjs';
import { renderClipboard } from '../lib/clipboard.mjs';

const catalog = JSON.parse(await readFile(join(root, 'dist/catalog.json'), 'utf8'));

test('all six email exports have inline typography, working layout fallbacks and no web-only CSS', async () => {
  for (const letter of catalog.letters) {
    for (const [mode, result] of Object.entries(letter.variants)) {
      const html = await readFile(join(root, 'dist/letters', `${letter.id}-${mode}.html`), 'utf8');
      assert.equal(html, result.html);
      const $ = load(html);
      assert.match($('.prose p').first().attr('style'), /font-family:.*Hampe Sans/);
      assert.match($('.paper').attr('style'), /padding:/);
      assert.match(html, /\[if mso\]/);
      assert.equal($('script, input, textarea, button, iframe, form').length, 0);
      assert.doesNotMatch(html, /var\(--|:where\(|color-mix\(|--shiki-|__MAIZZLE_/);
      assert.doesNotMatch(html, /localhost|127\.0\.0\.1|\/Users\//);
      assert.ok(result.bytes < 102 * 1024, `${letter.id}-${mode} exceeds the email size budget`);
    }
  }
});

test('fixed themes have different inline backgrounds; automatic theme keeps explicit dark overrides', () => {
  const { light, dark, auto } = catalog.letters[0].variants;
  assert.match(load(light.html)('.paper').attr('style'), /background-color: #(?:ffffff|fff)\b/i);
  assert.match(load(dark.html)('.paper').attr('style'), /background-color: #0B1624/i);
  assert.doesNotMatch(light.html, /@media\s*\(prefers-color-scheme/);
  assert.doesNotMatch(dark.html, /@media\s*\(prefers-color-scheme/);
  assert.match(auto.html, /@media\s*\(prefers-color-scheme:\s*dark\)/);
  assert.match(auto.html, /background-color:\s*#0B1624\s*!important/i);
  assert.equal(load(auto.html)('meta[name="color-scheme"]').attr('content'), 'light dark');
});

test('highlighted code uses the custom Harbor palette without CSS variable dependencies', () => {
  const { light, dark, auto } = catalog.letters[0].variants;
  assert.match(light.html, /#665A91/i);
  assert.match(dark.html, /#A6B5DE/i);
  assert.match(auto.html, /\.syntax-\d+\s*\{/);
  assert.match(load(auto.html)('pre').text(), /const letter/);
  assert.match(load(auto.html)('pre code').attr('style'), /Hampe Mono/);
  for (const result of [light, dark, auto]) {
    const $ = load(result.html);
    assert.match($('pre').attr('style'), /border:\s*1px solid/i);
    assert.match($('pre code').attr('style'), /background-color:\s*(?:transparent|rgba\(0,\s*0,\s*0,\s*0\))/i);
  }
});

test('plain text retains content and links, without CSS or markup', () => {
  for (const letter of catalog.letters) {
    const text = letter.variants.auto.plaintext;
    assert.ok(text.includes(letter.title));
    assert.match(text, /https:\/\/github.com\/halil-pan/);
    assert.doesNotMatch(text, /<style|@font-face|<table/);
  }
});

test('rich clipboard fragments survive the Feishu import contract without document CSS', () => {
  for (const letter of catalog.letters) {
    for (const variant of Object.values(letter.variants)) {
      for (const html of Object.values(variant.clipboard)) {
        const $ = load(html, null, false);
        assert.equal($('head, meta, style, script, pre, h1, h2, h3').length, 0);
        assert.equal($('table').first().attr('width'), '100%');
        assert.equal($('col').length, 0);
        assert.doesNotMatch(html, /min-width:\s*680px|width="680"/);
        assert.ok($.text().includes(letter.title));
        assert.ok($.text().includes(letter.signature));
        assert.match(html, /font-size:32px/);
        if (letter.id === 'letter') {
          assert.equal($('li[data-li-line="true"]').length, 3);
          assert.match(html, /&nbsp;&nbsp;/);
          assert.ok($('td').toArray().some(n => $(n).text().replaceAll('\u00a0', ' ').includes('const letter') && /border:1px solid/.test($(n).attr('style') || '')));
        }
      }
    }
  }
  assert.notEqual(catalog.letters[0].variants.auto.clipboard.light, catalog.letters[0].variants.auto.clipboard.dark);
});

test('clipboard metadata remains literal text and optional signatures stay optional', () => {
  const $ = load(renderClipboard({ title: '<img src=x onerror=alert(1)>', subtitle: 'A&B', signature: '' }, '<p>正文</p>'));
  assert.equal($('img').length, 0);
  assert.ok($.text().includes('<img src=x onerror=alert(1)>'));
  assert.ok($.text().includes('A&B'));
  assert.doesNotMatch($.text(), /HL/);
});

test('wide Markdown tables retain each labelled value in a phone-friendly layout', async () => {
  const renderer = await createMarkdownRenderer();
  try {
    const markdown = '| 名称 | 状态 | 地址 | 备注 |\n|---|---|---|---|\n| Halyard | 已完成 | https://example.com | 手机阅读 |';
    const body = renderer.render(markdown, 'light').html;
    const $ = load(renderClipboard({ title: '手机测试', subtitle: '', signature: '' }, body));
    for (const value of ['名称', '状态', '地址', '备注', 'Halyard', '已完成', 'https://example.com', '手机阅读']) assert.ok($.text().includes(value));
    assert.equal($('th').length, 0);
    assert.ok($('tr').toArray().every(row => $(row).children('td,th').length <= 1));
  } finally { renderer.close(); }
});

test('all bundled font and theme snapshots match the recorded hashes', async () => {
  const manifest = JSON.parse(await readFile(join(root, 'assets/sources.json'), 'utf8'));
  for (const asset of manifest.files) {
    const hash = createHash('sha256').update(await readFile(join(root, asset.path))).digest('hex');
    assert.equal(hash, asset.sha256, asset.path);
  }
});

test('the standalone preview distribution includes the font and theme licenses', async () => {
  assert.match(await readFile(join(root, 'dist/licenses/fonts/OFL.txt'), 'utf8'), /OPEN FONT LICENSE/i);
  assert.match(await readFile(join(root, 'dist/licenses/Harbor-MIT.txt'), 'utf8'), /MIT License/i);
  assert.match(await readFile(join(root, 'dist/UPSTREAM-NOTICES.md'), 'utf8'), /Hampe Font/);
});

test('Markdown escapes raw HTML, rejects script URLs and renders unsupported fences as plain code', async () => {
  const renderer = await createMarkdownRenderer();
  try {
    const { html } = renderer.render('<img src=x onerror=alert(1)>\n\n[link](javascript:alert(1))\n\n```unknownlang\n<script>test</script>\n```');
    const $ = load(html);
    assert.equal($('img, script').length, 0);
    assert.equal($('a[href^="javascript:"]').length, 0);
    assert.match($('code').text(), /<script>test<\/script>/);
  } finally { renderer.close(); }
});

test('task lists become static text and footnotes stay readable without form controls', async () => {
  const renderer = await createMarkdownRenderer();
  try {
    const { html } = renderer.render('- [x] 完成\n- [ ] 待做\n\n说明[^1]\n\n[^1]: 脚注正文');
    const $ = load(html);
    assert.equal($('input').length, 0);
    assert.match($.text(), /☑.*完成/s);
    assert.match($.text(), /☐.*待做/s);
    assert.match($.text(), /脚注正文/);
  } finally { renderer.close(); }
});

test('draft validation rejects invalid or oversized requests while allowing literal text in metadata', async () => {
  const [sample] = await readLetters();
  assert.throws(() => validateDraft(null));
  assert.throws(() => validateDraft({ ...sample, title: '  ' }), /标题/);
  assert.throws(() => validateDraft({ ...sample, markdown: 'x'.repeat(60_001) }), /过长/);
  assert.throws(() => validateDraft({ ...sample, subtitle: 42 }), /subtitle/);
  assert.equal(validateDraft({ ...sample, title: '<b>literal</b>' }).title, '<b>literal</b>');
});
