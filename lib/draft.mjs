import identity from '../halyard.config.mjs';

export const modes = ['light', 'dark', 'auto'];

export function validateDraft(draft) {
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) throw new Error('草稿格式不正确。');
  const result = {};
  for (const field of ['title', 'subtitle', 'markdown']) {
    if (typeof draft[field] !== 'string') throw new Error(`缺少草稿字段：${field}`);
    const limit = field === 'markdown' ? 60_000 : 500;
    if (draft[field].length > limit) throw new Error(`${field} 内容过长。`);
    result[field] = draft[field];
  }
  const signature = draft.signature ?? draft.author ?? identity.signature;
  if (typeof signature !== 'string' || signature.length > 500) throw new Error('署名格式不正确或内容过长。');
  result.signature = signature;
  if (!result.title.trim()) throw new Error('请先写一个邮件标题。');
  return result;
}
