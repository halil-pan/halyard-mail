export function createRendererClient() {
  const worker = new Worker(new URL('./render-worker.js', import.meta.url), { type: 'module' });
  const pending = new Map();
  let nextId = 0;
  let resolveReady, rejectReady;
  const ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
  const timeout = setTimeout(() => fail('编辑器加载超时，请检查网络后刷新页面。'), 30_000);
  function fail(message) {
    clearTimeout(timeout);
    const error = new Error(message);
    rejectReady(error);
    for (const item of pending.values()) item.reject(error);
    pending.clear();
    worker.terminate();
  }
  worker.onerror = event => { event.preventDefault(); fail('编辑器加载失败，请刷新页面重试。'); };
  worker.onmessage = ({ data }) => {
    if (data.type === 'ready') { clearTimeout(timeout); resolveReady(); return; }
    if (data.type === 'error') { fail(data.error); return; }
    const item = pending.get(data.id);
    if (!item) return;
    pending.delete(data.id);
    data.error ? item.reject(new Error(data.error)) : item.resolve(data.result);
  };
  return {
    ready,
    async render(draft, mode) {
      await ready;
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        pending.set(id, { resolve, reject });
        worker.postMessage({ id, draft, mode });
      });
    },
  };
}
