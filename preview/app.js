import { createRendererClient } from './render-client.js';

const $ = selector => document.querySelector(selector);
const fields = ['title', 'subtitle', 'signature', 'markdown'];
const storageKey = id => `halyard:draft:v1:${id}`;
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let catalog;
let selected;
let mode = 'light';
let editable = false;
let timer;
let requestId = 0;
let output;
let outputKey;
let copyFeedbackTimer;
const cache = new Map();
let renderer;
for (const field of fields) $(`#${field}`).disabled = true;
$('#download-markdown').disabled = true;

function draft() { return Object.fromEntries(fields.map(field => [field, $(`#${field}`).value])); }
function key(value = draft(), theme = mode) { return JSON.stringify([value, theme]); }
function status(message) { $('#render-status').textContent = message; }
function exportsEnabled(enabled) {
  $('#copy-email').disabled = !enabled;
  document.querySelectorAll('[data-download]').forEach(button => { button.disabled = !enabled; });
}
function setTheme() { document.documentElement.dataset.theme = mode === 'auto' ? (systemTheme.matches ? 'dark' : 'light') : mode; }
function clipboardHtml(result = output) { return result.clipboard[mode === 'auto' ? (systemTheme.matches ? 'dark' : 'light') : mode]; }
function updatePreview() {
  if (!output) return;
  $('#letter-preview').srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px 0;background:${mode === 'dark' || (mode === 'auto' && systemTheme.matches) ? '#101F2F' : '#F4F8FB'}">${clipboardHtml()}</body></html>`;
}
function show(result, resultKey) {
  output = result;
  outputKey = resultKey;
  updatePreview();
  $('#subject-preview').textContent = draft().title;
  $('#html-size').textContent = `${(result.bytes / 1024).toFixed(1)} KiB HTML`;
  status(editable ? '预览已更新' : '静态信笺预览');
  exportsEnabled(true);
}

async function renderCurrent() {
  clearTimeout(timer);
  const id = ++requestId;
  const value = draft();
  const resultKey = key(value);
  exportsEnabled(false);
  if (cache.has(resultKey)) { show(cache.get(resultKey), resultKey); return true; }
  if (!editable) { status('编辑器正在准备中，请稍候。'); return false; }
  status('正在排版…');
  try {
    const result = await renderer.render(value, mode);
    if (id !== requestId) return false;
    cache.set(resultKey, result);
    if (cache.size > 30) cache.delete(cache.keys().next().value);
    show(result, resultKey);
    return true;
  } catch (error) {
    if (id === requestId) status(error.message || '预览连接中断，请检查本地服务。');
    return false;
  }
}

function saveDraft() {
  try { localStorage.setItem(storageKey(selected.id), JSON.stringify(draft())); }
  catch { $('#draft-hint').textContent = '当前浏览器无法保存草稿，请及时下载 Markdown。'; }
}

function selectLetter(id) {
  selected = catalog.letters.find(letter => letter.id === id);
  if (!selected) return;
  const original = Object.fromEntries(fields.map(field => [field, selected[field]]));
  let value = original;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(id)) || 'null');
    if (editable && saved && ['title', 'subtitle', 'markdown'].every(field => typeof saved[field] === 'string')) {
      value = { ...original, ...Object.fromEntries(fields.filter(field => typeof saved[field] === 'string').map(field => [field, saved[field]])) };
      if (typeof saved.signature !== 'string' && typeof saved.author === 'string') value.signature = saved.author;
    }
  } catch { /* The original sample remains usable without browser storage. */ }
  for (const field of fields) $(`#${field}`).value = value[field];
  $('#character-count').textContent = `${value.markdown.length.toLocaleString('zh-CN')} 字`;
  renderCurrent();
}

function download(content, type, extension) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `halyard-${selected.id}-${mode}.${extension}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('#draft-form').addEventListener('submit', event => event.preventDefault());
$('#draft-form').addEventListener('input', () => {
  ++requestId;
  clearTimeout(timer);
  exportsEnabled(false);
  saveDraft();
  $('#subject-preview').textContent = draft().title;
  $('#character-count').textContent = `${$('#markdown').value.length.toLocaleString('zh-CN')} 字`;
  status('草稿已保存，正在准备预览…');
  timer = setTimeout(renderCurrent, 550);
});
for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    setTheme();
    renderCurrent();
  });
}
for (const button of document.querySelectorAll('[data-device]')) {
  button.addEventListener('click', () => {
    $('#preview-stage').dataset.device = button.dataset.device;
    document.querySelectorAll('[data-device]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  });
}
systemTheme.addEventListener('change', () => { setTheme(); updatePreview(); });
const downloadMenu = $('#download-menu');
function dismissDownloadMenu() { downloadMenu.open = false; }
function dismissOnEscape(event) {
  if (event.key === 'Escape' && downloadMenu.open) {
    dismissDownloadMenu();
    downloadMenu.querySelector('summary').focus();
  }
}
document.addEventListener('pointerdown', event => {
  if (!downloadMenu.contains(event.target)) dismissDownloadMenu();
});
document.addEventListener('keydown', dismissOnEscape);
// Pointer events inside the email iframe don't bubble to the editor document.
$('#letter-preview').addEventListener('load', () => {
  const content = $('#letter-preview').contentDocument;
  content?.addEventListener('pointerdown', dismissDownloadMenu);
  content?.addEventListener('keydown', dismissOnEscape);
});
for (const button of document.querySelectorAll('[data-download]')) {
  button.addEventListener('click', async () => {
    const format = button.dataset.download;
    if (format !== 'markdown' && outputKey !== key() && !await renderCurrent()) return;
    if (format === 'html') download(output.html, 'text/html; charset=utf-8', 'html');
    else if (format === 'text') download(output.plaintext, 'text/plain; charset=utf-8', 'txt');
    else download($('#markdown').value, 'text/markdown; charset=utf-8', 'md');
    $('#download-menu').open = false;
  });
}
$('#copy-email').addEventListener('click', async () => {
  if (outputKey !== key() && !await renderCurrent()) return;
  const button = $('#copy-email');
  clearTimeout(copyFeedbackTimer);
  button.disabled = true;
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([clipboardHtml()], { type: 'text/html' }),
        'text/plain': new Blob([output.plaintext], { type: 'text/plain' }),
      })]);
      status('邮件已复制，可粘贴到飞书邮箱。');
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(output.plaintext);
      status('已复制纯文本；当前浏览器不支持复制邮件排版。');
    } else {
      throw new Error('当前浏览器无法访问剪贴板，请使用下载。');
    }
    button.textContent = '已复制';
    copyFeedbackTimer = setTimeout(() => { button.textContent = '复制邮件'; }, 2200);
  } catch (error) {
    status(error.name === 'NotAllowedError' ? '复制未获浏览器允许，请使用下载。' : error.message);
  } finally { button.disabled = false; }
});
$('#download-markdown').addEventListener('click', () => download($('#markdown').value, 'text/markdown; charset=utf-8', 'md'));

try {
  renderer = createRendererClient();
  status('正在准备编辑器…');
  const ready = renderer.ready;
  // Observe initialization immediately, including while catalog.json loads.
  ready.catch(() => {});
  const response = await fetch('./catalog.json');
  if (!response.ok) throw new Error('信笺未生成，请先运行构建。');
  catalog = await response.json();
  await ready;
  editable = true;
  for (const field of fields) $(`#${field}`).disabled = false;
  $('#download-markdown').disabled = false;
  selectLetter(catalog.letters[0].id);
} catch (error) {
  status(error.message);
  $('#subject-preview').textContent = '暂时无法打开信笺';
}
