import { normalizeConfig } from './core.mjs';

export function workflowState(run) {
  if (!run) return { value: 'no runs', status: 'unavailable' };
  if (run.status !== 'completed') {
    const running = ['in_progress', 'queued', 'waiting', 'pending', 'requested'].includes(run.status);
    return { value: run.status === 'in_progress' ? 'running' : running ? run.status.replaceAll('_', ' ') : 'unknown', status: running ? 'neutral' : 'unavailable' };
  }
  const table = { success: ['passing', 'success'], failure: ['failing', 'failure'], timed_out: ['timed out', 'failure'], cancelled: ['cancelled', 'warning'], action_required: ['action required', 'warning'], skipped: ['skipped', 'warning'], neutral: ['neutral', 'warning'], stale: ['stale', 'warning'] };
  const [value, status] = table[run.conclusion] ?? ['unknown', 'unavailable'];
  return { value, status };
}

async function getJson(endpoint, { fetchImpl, token, timeout }) {
  const headers = { Accept: 'application/json' };
  if (endpoint.startsWith('https://api.github.com/')) {
    headers.Accept = 'application/vnd.github+json';
    headers['X-GitHub-Api-Version'] = '2022-11-28';
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetchImpl(endpoint, { headers, signal: AbortSignal.timeout(timeout), cache: 'no-store' });
  if (!response.ok) throw Object.assign(new Error(`HTTP ${response.status}`), { httpStatus: response.status });
  return response.json();
}

export async function fetchState(config, { fetchImpl = fetch, token = '', timeout = 12000 } = {}) {
  const c = normalizeConfig(config), g = c.github;
  const options = { fetchImpl, token, timeout };
  const warnings = [];
  const endpoint = `https://api.github.com/repos/${g.repository}/actions/workflows/${encodeURIComponent(g.workflow)}/runs?branch=${encodeURIComponent(g.branch)}&per_page=1`;
  const buildPromise = getJson(endpoint, options).then(data => {
    if (!Array.isArray(data.workflow_runs)) throw new Error('Invalid workflow response.');
    const run = data.workflow_runs[0];
    return { ...workflowState(run), source: run?.html_url || endpoint };
  }).catch(error => {
    warnings.push(`GitHub: ${error.httpStatus === 403 || error.httpStatus === 429 ? 'API rate limit or permissions' : error.message}`);
    return { value: error.httpStatus === 404 ? 'not found' : 'unavailable', status: 'unavailable', source: endpoint };
  });
  const npmPromise = c.npm.package ? getJson(`https://registry.npmjs.org/${encodeURIComponent(c.npm.package)}/${encodeURIComponent(c.npm.tag)}`, options).then(data => {
    if (typeof data.version !== 'string' || !/^[a-zA-Z0-9.+-]{1,100}$/.test(data.version)) throw new Error('Invalid npm version response.');
    return { value: `v${data.version}`, status: 'neutral', source: `https://www.npmjs.com/package/${c.npm.package}` };
  }).catch(error => {
    warnings.push(`npm: ${error.message}`);
    return { value: error.httpStatus === 404 ? 'not published' : 'unavailable', status: 'unavailable', source: `https://www.npmjs.com/package/${c.npm.package}` };
  }) : Promise.resolve(null);
  const [build, npm] = await Promise.all([buildPromise, npmPromise]);
  return { build, ...(npm ? { npm } : {}), warnings };
}
