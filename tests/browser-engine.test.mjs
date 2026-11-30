import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from 'cheerio';
import { createBrowserEngine } from '../lib/browser-engine.mjs';

test('browser renderer preserves editable content, links, theme variants and safe metadata without a server', async () => {
  const engine = await createBrowserEngine();
  try {
    const draft = { title: '<b>在线邮件</b>', subtitle: '浏览器本地排版', signature: 'HL', markdown: '你好，**在线编辑**。\n\n[主页](https://github.com/halil-pan)\n\n<script>alert(1)</script>\n\n```typescript\nconst a = () => "abc";\n```' };
    for (const mode of ['light', 'dark', 'auto']) {
      const result = engine.render(draft, mode);
      const $ = load(result.html);
      assert.equal($('script,input,iframe,form').length, 0);
      assert.equal($('title').text(), draft.title);
      assert.match($('body').text().replaceAll('\u00a0', ' '), /const a = \(\) => "abc";/);
      assert.match(result.plaintext, /https:\/\/github.com\/halil-pan/);
      assert.match(result.plaintext, /在线编辑/);
      assert.doesNotMatch(result.plaintext, /<style|@font-face/);
      assert.equal(result.bytes, new TextEncoder().encode(result.html).length);
      assert.equal(load(Object.values(result.clipboard)[0], null, false)('table').first().attr('width'), '100%');
      if (mode === 'auto') {
        assert.deepEqual(Object.keys(result.clipboard), ['light', 'dark']);
        assert.match(result.html, /\.email-dark-\d+\{.*!important/);
        assert.notEqual(result.clipboard.light, result.clipboard.dark);
      }
    }
    assert.throws(() => engine.render({ ...draft, markdown: 'x'.repeat(60_001) }), /过长/);
  } finally { engine.close(); }
});

test('browser highlighter handles all bundled languages and unknown fences', async () => {
  const engine = await createBrowserEngine();
  try {
    for (const [lang, code] of Object.entries({ typescript: 'const a: number = 1;', javascript: 'const a = () => 1;', json: '{"a":1}', css: 'a { color: red; }', html: '<p>Hello</p>', bash: 'echo hello', markdown: '**Hello**', unknownlang: '<script>literal</script>' })) {
      const result = engine.render({ title: lang, subtitle: '', signature: '', markdown: `\`\`\`${lang}\n${code}\n\`\`\`` }, 'light');
      assert.ok(load(result.html)('body').text().replaceAll('\u00a0', ' ').includes(code), lang);
      assert.equal(load(result.html)('script').length, 0);
    }
  } finally { engine.close(); }
});
