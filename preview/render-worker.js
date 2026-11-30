import { createBrowserEngine } from '../lib/browser-engine.mjs';

const engine = createBrowserEngine();
engine.then(() => self.postMessage({ type: 'ready' }), () => self.postMessage({ type: 'error', error: '编辑器初始化失败，请刷新页面重试。' }));
self.onmessage = async ({ data }) => {
  try {
    const renderer = await engine;
    self.postMessage({ id: data.id, result: renderer.render(data.draft, data.mode) });
  } catch (error) {
    self.postMessage({ id: data.id, error: error.message || '生成邮件失败，请重试。' });
  }
};
