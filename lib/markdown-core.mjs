import MarkdownIt from 'markdown-it';
import footnotes from 'markdown-it-footnote';
import taskLists from 'markdown-it-task-lists';
import { load } from 'cheerio';

export const languages = ['typescript', 'javascript', 'json', 'css', 'html', 'bash', 'markdown'];
const aliases = { ts: 'typescript', js: 'javascript', sh: 'bash', shell: 'bash', md: 'markdown', xml: 'html' };

export function createMarkdownRendererFromHighlighter(highlighter, light, dark) {
  const md = new MarkdownIt({ html: false, linkify: true, typographer: true }).use(footnotes).use(taskLists);
  md.renderer.rules.table_open = () => '<div class="table-scroll"><table>\n';
  md.renderer.rules.table_close = () => '</table></div>\n';
  md.renderer.rules.fence = (tokens, index) => tokens[index].meta?.highlighted || '';

  function render(markdown, mode = 'auto') {
    const darkRules = new Map();
    const tokens = md.parse(markdown, {});
    for (const token of tokens) {
      if (token.type !== 'fence') continue;
      const requested = token.info.trim().split(/\s+/)[0];
      const lang = aliases[requested] || requested;
      const supported = languages.includes(lang) ? lang : 'text';
      const highlighted = highlighter.codeToHtml(token.content.replace(/\n$/, ''), mode === 'auto'
        ? { lang: supported, themes: { light: light.name, dark: dark.name }, defaultColor: 'light' }
        : { lang: supported, theme: mode === 'dark' ? dark.name : light.name });
      const $ = load(highlighted, null, false);
      // The email stylesheet owns the whole code container. Shiki's inline
      // canvas background would otherwise erase the box behind the code.
      $('pre').attr('class', 'highlight-code').removeAttr('tabindex').removeAttr('style');
      $('[style]').each((_, element) => {
        const item = $(element);
        const declarations = (item.attr('style') || '').split(';').map(s => s.trim()).filter(Boolean);
        const normal = [];
        const alternate = [];
        for (const declaration of declarations) {
          const colon = declaration.indexOf(':');
          const property = declaration.slice(0, colon).trim();
          const value = declaration.slice(colon + 1).trim();
          if (property === '--shiki-dark') alternate.push(`color: ${value} !important;`);
          else if (property.startsWith('--shiki-dark-')) alternate.push(`${property === '--shiki-dark-bg' ? 'background-color' : property.slice(13)}: ${value} !important;`);
          else if (!property.startsWith('--')) normal.push(`${property}: ${value}`);
        }
        item.attr('style', normal.join('; '));
        if (mode === 'auto' && alternate.length) {
          const rule = alternate.join(' ');
          if (!darkRules.has(rule)) darkRules.set(rule, `syntax-${darkRules.size}`);
          item.addClass(darkRules.get(rule));
        }
      });
      token.meta = { highlighted: $.html() };
    }
    const $ = load(md.renderer.render(tokens, md.options, {}), null, false);
    $('input.task-list-item-checkbox').each((_, element) => {
      const done = $(element).attr('checked') !== undefined;
      $(element).replaceWith(`<span aria-label="${done ? '已完成' : '未完成'}">${done ? '☑' : '☐'}</span>`);
    });
    return {
      html: $.html(),
      darkCss: [...darkRules].map(([rule, className]) => `.${className} { ${rule} }`).join('\n'),
    };
  }
  return { render, close: () => highlighter.dispose() };
}
