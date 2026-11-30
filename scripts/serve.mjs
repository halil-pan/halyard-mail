import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, sep, extname, join } from 'node:path';
import { createEngine, root } from '../lib/engine.mjs';
import { buildProject } from './build.mjs';

const host = '127.0.0.1';
const port = Number(process.env.HALYARD_PORT || 4187);
const engine = await createEngine();
await buildProject(engine);
const output = join(root, 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml' };

const server = createServer(async (request, response) => {
  const json = (status, value) => {
    response.writeHead(status, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(value));
  };
  try {
    const pathname = new URL(request.url, `http://${host}:${port}`).pathname;
    if (pathname === '/api/status') return json(200, { editable: true });
    if (pathname === '/api/render' && request.method === 'POST') {
      if (request.headers.origin && request.headers.origin !== `http://${host}:${port}` && request.headers.origin !== `http://localhost:${port}`) return json(403, { error: '请在本地预览中编辑。' });
      const chunks = [];
      let length = 0;
      for await (const chunk of request) {
        length += chunk.length;
        if (length > 256_000) return json(413, { error: '草稿过长，请缩短后再试。' });
        chunks.push(chunk);
      }
      const { draft, mode } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      return json(200, await engine.render(draft, mode));
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return json(405, { error: '不支持此操作。' });
    const file = resolve(output, `.${decodeURIComponent(pathname === '/' ? '/index.html' : pathname)}`);
    if (!file.startsWith(output + sep)) return json(403, { error: '路径不可访问。' });
    if (!(await stat(file)).isFile()) return json(404, { error: '文件不存在。' });
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': extname(file) === '.woff2' ? 'public, max-age=86400' : 'no-cache' });
    response.end(request.method === 'HEAD' ? undefined : await readFile(file));
  } catch (error) {
    if (error.code === 'ENOENT') return json(404, { error: '文件不存在。' });
    console.error(error.message);
    json(400, { error: '生成失败，请检查正文与标题后重试。' });
  }
});

server.on('error', async error => { console.error(error.message); await engine.close(); process.exitCode = 1; });
server.listen(port, host, () => console.log(`Halyard → http://${host}:${port}`));
let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  server.close();
  await engine.close();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
