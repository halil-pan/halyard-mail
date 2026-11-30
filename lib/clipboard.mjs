import { load } from 'cheerio';
import config from '../halyard.config.mjs';
import { palettes } from '../vendor/harbor/palettes.mjs';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Rich-text paste is a second rendering target: Feishu drops document CSS,
// normalises headings and ignores block margins. Percentage tables stay fluid;
// pixel columns become unshrinkable widths in the imported email.
export function renderClipboard(letter, bodyHtml, mode = 'light') {
  const p = palettes[mode === 'dark' ? 'dark' : 'light'];
  const $ = load(bodyHtml, null, false);
  const font = config.fonts.body;
  const mono = config.fonts.code;
  const wrap = 'word-break:break-word;overflow-wrap:anywhere;';
  const textStyle = (size = 16, color = p.foreground, family = font) => `font-family:${family};font-size:${size}px;color:${color};${wrap}`;
  function inline(nodes, size = 16, family = font) {
    return nodes.map(node => {
      if (node.type === 'text') return `<span style="${escape(textStyle(size, p.foreground, family))}">${escape(node.data)}</span>`;
      if (node.type !== 'tag') return '';
      const item = $(node);
      const content = inline(node.children || [], size, family);
      if (node.name === 'br') return '<br>';
      if (node.name === 'img') return $.html(item.attr('style', 'display:block;max-width:100%;height:auto'));
      if (node.name === 'a') return `<a class="not-doclink" href="${escape(item.attr('href') || '')}" style="color:${p.accent};text-decoration:underline">${content.replaceAll(`color:${p.foreground}`, `color:${p.accent}`)}</a>`;
      if (node.name === 'code') return `<span style="${escape(textStyle(13, p.foreground, mono))}background-color:${p.subtle}">${escape(item.text())}</span>`;
      const styles = {
        strong: 'font-weight:700', b: 'font-weight:700', em: 'font-style:italic', i: 'font-style:italic',
        s: 'text-decoration:line-through', del: 'text-decoration:line-through',
      };
      if (styles[node.name]) return `<span style="${styles[node.name]}">${content}</span>`;
      return `<span${item.attr('style') ? ` style="${escape(item.attr('style'))}"` : ''}>${content}</span>`;
    }).join('');
  }
  const table = (content, cell = '', mail = false) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;table-layout:fixed;border-collapse:collapse;${mail ? `max-width:${config.width}px;margin:0 auto;` : ''}"><tbody><tr><td style="min-width:0;${wrap}${cell}">${content}</td></tr></tbody></table>`;
  const block = (content, padding = '0 0 20px', extra = '') => `<tr><td style="padding:${padding};line-height:31.2px;min-width:0;${wrap}${extra}">${content}</td></tr>`;
  function list(node, depth = 1) {
    const ordered = node.name === 'ol';
    const marker = ordered ? 'number' : 'bullet';
    const listStyle = ordered ? ['decimal', 'lower-alpha', 'lower-roman'] : ['disc', 'circle', 'square'];
    return `<${node.name} data-list-${ordered ? 'number' : 'bullet'}="true" style="margin:0;padding-left:${depth > 1 ? 24 : 0}px;list-style-position:inside">${$(node).children('li').toArray().map(li => {
      const children = li.children || [];
      const text = children.filter(n => n.name !== 'ul' && n.name !== 'ol').flatMap(n => n.name === 'p' ? n.children : [n]);
      const nested = children.filter(n => n.name === 'ul' || n.name === 'ol').map(n => list(n, depth + 1)).join('');
      return `<li class="temp-li ${marker}${depth}" data-li-line="true" data-list="${marker}${depth}" dir="auto" style="line-height:1.95;margin:0;padding-left:0;display:list-item;list-style-type:${listStyle[(depth - 1) % 3]};font-size:16px;list-style-position:inside"><span style="font-family:inherit">${inline(text)}</span>${nested}</li>`;
    }).join('')}</${node.name}>`;
  }
  function blocks(nodes) {
    return nodes.map(node => {
      if (node.type !== 'tag') return '';
      const item = $(node);
      if (/^h[1-6]$/.test(node.name)) {
        const size = { h1: 27, h2: 23, h3: 19 }[node.name] || 16;
        return block(`<div style="line-height:1.5;font-weight:700">${inline(node.children, size)}</div>`, '12px 0 14px');
      }
      if (node.name === 'p') return block(inline(node.children));
      if (node.name === 'ul' || node.name === 'ol') return block(list(node));
      if (node.name === 'blockquote') {
        return block(table(`<div style="line-height:31.2px">${inline(item.find('p').length ? item.find('p').toArray().flatMap((n, i) => i ? [{ type: 'tag', name: 'br', children: [] }, ...n.children] : n.children) : node.children)}</div>`, `padding:14px 12px;background-color:${p.subtle};border-left:3px solid ${p.accent}`));
      }
      if (node.name === 'pre') {
        const code = item.find('code');
        // NBSP preserves indentation when the editor replaces pre/code with lines.
        const codeHtml = code.html().replace(/(^|>)( +)/g, (_, before, spaces) => before + '&nbsp;'.repeat(spaces.length));
        const c = load(codeHtml, null, false);
        c('span').each((_, span) => c(span).attr('style', `${c(span).attr('style') || ''};font-family:${mono};font-size:13px;${wrap}`));
        const lines = c.html().split('\n').map(line => `<div style="line-height:23.4px"><span style="${escape(textStyle(13, p.foreground, mono))}">${line || '&nbsp;'}</span></div>`).join('');
        return block(table(lines, `padding:16px 12px;background-color:${p.surface};border:1px solid ${p.border}`));
      }
      if (node.name === 'hr') return `<tr><td style="padding:0 0 24px;border-top:1px solid ${p.border};font-size:1px;line-height:1px">&nbsp;</td></tr>`;
      if (node.name === 'table') {
        const headers = item.find('thead th').toArray();
        // Wide Markdown tables become labelled records at every width, so the
        // pasted email needs no media query to remain readable on a phone.
        if (headers.length > 3) {
          const records = item.find('tbody tr').toArray().map(row => {
            const fields = $(row).children('td').toArray().map((cell, i) => {
              const label = headers[i] ? inline(headers[i].children, 14) : '';
              return `<div style="line-height:1.85"><b>${label}</b>${label ? '：' : ''}${inline(cell.children, 14)}</div>`;
            }).join('');
            return block(table(fields, `padding:12px;background-color:${p.surface};border:1px solid ${p.border}`), '0 0 12px');
          }).join('');
          return records;
        }
        item.find('th,td').each((_, cell) => {
          const value = $(cell);
          value.html(inline(cell.children, 14));
          value.attr('style', `padding:10px 8px;border:1px solid ${p.border};text-align:left;line-height:23.8px;min-width:0;${wrap}${cell.name === 'th' ? `background-color:${p.subtle};font-weight:700` : ''}`);
        });
        item.attr('width', '100%').attr('cellpadding', '0').attr('cellspacing', '0').attr('style', 'width:100%;table-layout:fixed;border-collapse:collapse');
        return block($.html(node));
      }
      return blocks(node.children || []);
    }).join('');
  }
  const title = block(`<div style="line-height:1.45"><span style="${escape(textStyle(32))}font-weight:700">${escape(letter.title)}</span></div>`, '0 0 12px');
  const subtitle = letter.subtitle ? block(`<div style="line-height:1.85"><span style="${escape(textStyle(15, p.muted))}">${escape(letter.subtitle)}</span></div>`, '0 0 34px') : '';
  const signature = letter.signature ? block(`<span style="${escape(textStyle(20, p.accent))}font-weight:700">${escape(letter.signature)}</span>`, '16px 0 0') : '';
  const rows = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;table-layout:fixed;border-collapse:collapse"><tbody>${title}${subtitle}${blocks($.root().contents().toArray())}${signature}</tbody></table>`;
  return table(rows, `padding:32px 6%;background-color:${p.background};vertical-align:top`, true);
}
