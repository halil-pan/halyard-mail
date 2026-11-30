export const PALETTE = Object.freeze({
  light: { accent: '#0369A1', ink: '#075985', subtle: '#E9F6FF', onAccent: '#FFFFFF' },
  dark: { accent: '#38BDF8', ink: '#C9EDFF', subtle: '#142E42', onAccent: '#082F49' },
});

export const DEFAULT_CONFIG = {
  version: 1,
  signature: { name: 'HL', message: 'open source', url: '' },
  github: { repository: 'owner/repo', branch: 'main', workflow: 'ci.yml', workflowName: 'CI' },
  npm: { package: '', tag: 'latest', label: 'npm' },
  license: { text: 'MIT', url: '' },
  extra: [],
  outputDir: '.badges',
  assetBaseUrl: '',
  markdownStyle: 'github',
  palette: PALETTE,
};

export function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
}

function text(value, name, max = 100, allowEmpty = false) {
  if (typeof value !== 'string' || (!allowEmpty && !value.trim()) || [...value].length > max || /[\u0000-\u001f\u007f]/.test(value)) throw new Error(`${name} must be ${allowEmpty ? 'a' : 'a nonempty'} string of at most ${max} characters.`);
  return value.trim();
}

function url(value, name) {
  const v = text(value, name, 1000, true);
  if (!v) return '';
  let parsed;
  try { parsed = new URL(v); } catch { throw new Error(`${name} must be an https URL.`); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error(`${name} must be an https URL without credentials.`);
  return v.replace(/\/$/, '');
}

export function normalizeConfig(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Configuration must be a JSON object.');
  const allowed = new Set(Object.keys(DEFAULT_CONFIG));
  for (const key of Object.keys(input)) if (!allowed.has(key)) throw new Error(`Unknown configuration key: ${key}`);
  if ((input.version ?? 1) !== 1) throw new Error('Unsupported configuration version. Expected 1.');
  const c = { ...structuredClone(DEFAULT_CONFIG), ...input };
  for (const key of ['signature', 'github', 'npm', 'license']) {
    if (input[key] != null && (typeof input[key] !== 'object' || Array.isArray(input[key]))) throw new Error(`${key} must be an object.`);
    const fields = DEFAULT_CONFIG[key];
    for (const f of Object.keys(input[key] ?? {})) if (!(f in fields)) throw new Error(`Unknown ${key} key: ${f}`);
    c[key] = { ...fields, ...input[key] };
  }
  c.signature.name = text(c.signature.name, 'signature.name', 32);
  c.signature.message = text(c.signature.message, 'signature.message', 64, true);
  c.signature.url = url(c.signature.url, 'signature.url');
  c.github.repository = text(c.github.repository, 'github.repository', 200);
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\/[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(c.github.repository)) throw new Error('github.repository must be owner/repo.');
  c.github.branch = text(c.github.branch, 'github.branch', 160);
  if (/[\s~^:?*\[\\]/.test(c.github.branch) || c.github.branch.includes('..') || c.github.branch.includes('@{') || c.github.branch.startsWith('-')) throw new Error('github.branch is not a valid branch name.');
  c.github.workflow = text(c.github.workflow, 'github.workflow', 100);
  if (!/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.ya?ml$/.test(c.github.workflow) || c.github.workflow.includes('..') || c.github.workflow === 'halio-badges.yml') throw new Error('github.workflow must name the monitored YAML file, not halio-badges.yml.');
  c.github.workflowName = text(c.github.workflowName, 'github.workflowName', 100);
  if (c.github.workflowName.includes('${{') || c.github.branch.includes('${{')) throw new Error('Workflow names and branches must be literal values, not Actions expressions.');
  if (c.github.workflowName === 'Halio badges') throw new Error('Monitor your CI workflow, not the badge updater.');
  c.npm.package = text(c.npm.package, 'npm.package', 214, true);
  if (c.npm.package && !/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/.test(c.npm.package)) throw new Error('npm.package must be a package name, optionally @scope/name.');
  c.npm.tag = text(c.npm.tag, 'npm.tag', 64);
  if (!/^[a-zA-Z0-9_.-]+$/.test(c.npm.tag)) throw new Error('npm.tag must be an npm dist-tag or version.');
  c.npm.label = text(c.npm.label, 'npm.label', 32);
  c.license.text = text(c.license.text, 'license.text', 64, true);
  c.license.url = url(c.license.url, 'license.url');
  c.outputDir = text(c.outputDir, 'outputDir', 160);
  if (c.outputDir.startsWith('/') || c.outputDir.includes('\\') || !/^[a-zA-Z0-9._/-]+$/.test(c.outputDir) || c.outputDir.split('/').some(p => !p || p === '.' || p === '..' || ['.git', '.github', '.halio', 'node_modules'].includes(p))) throw new Error('outputDir must be a safe relative directory such as .badges.');
  c.assetBaseUrl = url(c.assetBaseUrl, 'assetBaseUrl');
  if (!['github', 'picture'].includes(c.markdownStyle)) throw new Error('markdownStyle must be github or picture.');
  if (!Array.isArray(c.extra) || c.extra.length > 12) throw new Error('extra must be an array of at most 12 badges.');
  const ids = new Set(['signature', 'npm', 'build', 'license']);
  c.extra = c.extra.map(b => {
    if (!b || typeof b !== 'object' || Object.keys(b).some(k => !['id', 'label', 'value', 'url'].includes(k))) throw new Error('Each extra badge needs id, label, value and optional url.');
    if (!/^[a-z][a-z0-9-]{0,39}$/.test(b.id) || ids.has(b.id)) throw new Error(`Invalid or duplicate badge id: ${b.id}`);
    ids.add(b.id);
    return { id: b.id, label: text(b.label, 'extra.label', 32), value: text(b.value, 'extra.value', 80), url: url(b.url ?? '', 'extra.url') };
  });
  if (input.palette != null && (typeof input.palette !== 'object' || Array.isArray(input.palette))) throw new Error('palette must be an object.');
  c.palette = {};
  for (const theme of ['light', 'dark']) {
    const supplied = input.palette?.[theme] ?? {};
    for (const k of Object.keys(supplied)) if (!(k in PALETTE[theme])) throw new Error(`Unknown palette.${theme} key: ${k}`);
    c.palette[theme] = { ...PALETTE[theme], ...supplied };
    for (const color of Object.values(c.palette[theme])) if (!/^#[0-9A-Fa-f]{6}$/.test(color)) throw new Error('Palette colors must use #RRGGBB.');
  }
  return c;
}

function width(s, size = 10.5) {
  return Math.ceil([...s].reduce((n, ch) => n + (/[ilI1|.,:' ]/.test(ch) ? 3.7 : /[WM@%]/.test(ch) ? 9.8 : ch.codePointAt(0) > 255 ? 11 : /[A-Z0-9]/.test(ch) ? 7.1 : 6.4), 0) * size / 10.5);
}
function nodeText(x, y, value, fill, size = 10.5, weight = 400) {
  return `<text x="${x}" y="${y}" fill="${fill}" font-family="Verdana,Arial,sans-serif" font-size="${size}" font-weight="${weight}">${escapeXml(value)}</text>`;
}
function svg(w, h, title, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(title)}"><title>${escapeXml(title)}</title>${body}</svg>\n`;
}

export function renderSignature(config, theme) {
  const c = normalizeConfig(config), p = c.palette[theme];
  if (!p) throw new Error('Theme must be light or dark.');
  const { name, message } = c.signature;
  const nameWidth = name === 'HL' ? 14 : width(name, 11);
  const sep = 12 + nameWidth + 7;
  const w = message ? Math.max(60, sep + 10 + (message === 'open source' ? 68 : width(message)) + 21) : nameWidth + 24;
  let body = `<rect width="${w}" height="26" rx="13" fill="${p.accent}"/>` + nodeText(12, 17, name, p.onAccent, 11, 700);
  if (message) body += `<path d="M${sep} 8V18" stroke="${p.onAccent}" opacity=".35"/>` + nodeText(sep + 10, 17, message, p.onAccent);
  return svg(w, 26, `${name}${message ? ' · ' + message : ''}`, body);
}

export function renderBadge(config, theme, label, value, status = 'neutral') {
  const c = normalizeConfig(config), p = c.palette[theme];
  if (!p) throw new Error('Theme must be light or dark.');
  label = text(label, 'badge label', 64); value = text(value, 'badge value', 120);
  const labelMin = { npm: 40, build: 45, license: 60 }[label] ?? 0;
  const split = Math.max(labelMin, width(label) + 20);
  const valueMin = { npm: 60, build: 67, license: 42 }[label] ?? 0;
  const w = split + Math.max(valueMin, width(value) + 18);
  const semantic = theme === 'light' ? { failure: ['#B91C1C', '#FFFFFF'], warning: ['#B45309', '#FFFFFF'], unavailable: ['#64748B', '#FFFFFF'] } : { failure: ['#FDA4AF', '#4C0519'], warning: ['#FBBF24', '#422006'], unavailable: ['#94A3B8', '#0F172A'] };
  const [accent, foreground] = semantic[status] ?? [p.accent, p.onAccent];
  const body = `<defs><clipPath id="r"><rect width="${w}" height="24" rx="12"/></clipPath></defs><g clip-path="url(#r)"><rect width="${w}" height="24" fill="${p.subtle}"/><rect x="${split}" width="${w - split}" height="24" fill="${accent}"/>${nodeText(10, 16, label, p.ink)}${nodeText(split + 9, 16, value, foreground)}</g>`;
  return svg(w, 24, `${label}: ${value}`, body);
}

export function sourceUrls(config) {
  const c = normalizeConfig(config), g = c.github;
  return {
    github: `https://github.com/${g.repository}`,
    workflow: `https://github.com/${g.repository}/actions/workflows/${encodeURIComponent(g.workflow)}?query=branch%3A${encodeURIComponent(g.branch)}`,
    npm: c.npm.package ? `https://www.npmjs.com/package/${c.npm.package}` : '',
    assets: c.assetBaseUrl || `https://raw.githubusercontent.com/${g.repository}/${encodeURIComponent(g.branch)}/${c.outputDir}`,
  };
}

export function renderSet(config, state = {}) {
  const c = normalizeConfig(config), urls = sourceUrls(c);
  const defs = [{ id: 'signature', label: c.signature.name, value: c.signature.message, url: c.signature.url || urls.github }];
  if (c.npm.package) defs.push({ id: 'npm', label: c.npm.label, value: state.npm?.value ?? 'unavailable', status: state.npm?.status ?? 'unavailable', url: urls.npm });
  defs.push({ id: 'build', label: 'build', value: state.build?.value ?? 'unavailable', status: state.build?.status ?? 'unavailable', url: urls.workflow });
  if (c.license.text) defs.push({ id: 'license', label: 'license', value: c.license.text, url: c.license.url || `${urls.github}/blob/${encodeURIComponent(c.github.branch)}/LICENSE` });
  defs.push(...c.extra.map(b => ({ ...b })));
  const files = {};
  const badges = defs.map(d => {
    const result = { ...d };
    for (const theme of ['light', 'dark']) {
      result[theme] = d.id === 'signature' ? renderSignature(c, theme) : renderBadge(c, theme, d.label, d.value, d.status);
      files[`${theme}/${d.id}.svg`] = result[theme];
    }
    return result;
  });
  const markdown = badges.map(b => {
    const alt = escapeXml(b.id === 'build' ? 'build status' : b.id === 'npm' ? `${b.label} version` : `${b.label}${b.value ? ': ' + b.value : ''}`);
    const light = `${urls.assets}/light/${b.id}.svg`, dark = `${urls.assets}/dark/${b.id}.svg`;
    const href = b.url || urls.github;
    if (c.markdownStyle === 'picture') return `<a href="${escapeXml(href)}"><picture><source media="(prefers-color-scheme: dark)" srcset="${escapeXml(dark)}"><img alt="${alt}" src="${escapeXml(light)}"></picture></a>`;
    const fragment = theme => `${href.split('#')[0]}#gh-${theme}-mode-only`;
    return `<a href="${escapeXml(fragment('light'))}"><img alt="${alt}" src="${escapeXml(light)}#gh-light-mode-only"></a>\n<a href="${escapeXml(fragment('dark'))}"><img alt="${alt}" src="${escapeXml(dark)}#gh-dark-mode-only"></a>`;
  }).join('\n');
  files['README.md'] = markdown + '\n';
  return { config: c, badges, files, markdown };
}
