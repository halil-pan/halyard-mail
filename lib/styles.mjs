import config from '../halyard.config.mjs';
import { palettes } from '../vendor/harbor/palettes.mjs';

function colors(p) {
  return `
    body, .email-bg { background-color: ${p.surface}; color: ${p.foreground}; }
    .mail, .paper { background-color: ${p.background}; color: ${p.foreground}; }
    .signature, .prose a { color: ${p.accent}; }
    .subtitle { color: ${p.muted}; }
    .prose, .prose p, .prose li, .prose h1, .prose h2, .prose h3, .prose h4, .prose strong, .prose td, .prose th { color: ${p.foreground}; }
    .prose blockquote { background-color: ${p.subtle}; border-color: ${p.accent}; color: ${p.foreground}; }
    .prose code { background-color: ${p.subtle}; color: ${p.foreground}; }
    .prose pre { background-color: ${p.surface}; border-color: ${p.border}; color: ${p.foreground}; }
    .prose pre code { background-color: transparent; color: ${p.foreground}; }
    .prose th { background-color: ${p.subtle}; }
    .prose td, .prose th, .prose hr { border-color: ${p.border}; }
  `;
}

function important(css) {
  return css.replace(/;(?=\s*[\w-]+\s*:|\s*})/g, ' !important;');
}

export function emailStyles(mode, syntaxDarkCss = '') {
  const p = palettes[mode === 'dark' ? 'dark' : 'light'];
  const base = `
    body, table, td, p, a, h1, h2, h3, h4 { font-family: ${config.fonts.body}; }
    table { border-collapse: collapse; border-spacing: 0; }
    .email-bg { width: 100%; margin: 0; padding: 32px 16px; }
    .mail { width: 100%; max-width: ${config.width}px; margin: 0 auto; }
    .paper { padding: 44px 48px 36px; }
    .title { margin: 0 0 12px; font-size: 32px; line-height: 1.45; letter-spacing: -0.8px; font-weight: 700; word-break: break-word; overflow-wrap: anywhere; }
    .subtitle { margin: 0 0 34px; font-size: 15px; line-height: 1.85; }
    .prose { font-size: 16px; line-height: 1.95; word-wrap: break-word; overflow-wrap: anywhere; }
    .prose p { margin: 0 0 20px; }
    .prose h1 { margin: 32px 0 16px; font-size: 27px; line-height: 1.5; }
    .prose h2 { margin: 32px 0 14px; font-size: 23px; line-height: 1.5; }
    .prose h3 { margin: 28px 0 12px; font-size: 19px; line-height: 1.6; }
    .prose h4, .prose h5, .prose h6 { margin: 24px 0 12px; font-size: 16px; line-height: 1.7; }
    .prose strong { font-weight: 700; }
    .prose a { text-decoration: underline; word-break: break-word; }
    .prose ul, .prose ol { margin: 0 0 20px; padding-left: 24px; }
    .prose li { margin: 7px 0; }
    .prose li p { margin-bottom: 8px; }
    .prose blockquote { margin: 24px 0; padding: 16px 20px; border-left: 3px solid ${p.accent}; }
    .prose blockquote p { margin: 0; }
    .prose code, .prose pre { font-family: ${config.fonts.code}; font-variant-ligatures: contextual; }
    .prose code { padding: 2px 5px; font-size: 13px; border-radius: 3px; }
    .prose pre { display: block; box-sizing: border-box; margin: 22px 0; padding: 18px 20px; border: 1px solid ${p.border}; font-size: 13px; line-height: 1.8; white-space: pre-wrap; word-break: break-word; border-radius: 6px; }
    .prose pre code { display: block; padding: 0; font-size: 13px; line-height: 1.8; border-radius: 0; background-color: transparent; }
    .prose .line { white-space: pre-wrap; }
    .table-scroll { margin: 22px 0; }
    .prose table { width: 100%; table-layout: fixed; font-size: 14px; line-height: 1.7; }
    .prose td, .prose th { padding: 12px 14px; border: 1px solid ${p.border}; text-align: left; word-break: break-word; }
    .prose img { display: block; max-width: 100%; height: auto; margin: 20px auto; }
    .prose hr { margin: 28px 0; border: 0; border-top: 1px solid ${p.border}; }
    .closing { padding-top: 16px; font-size: 15px; line-height: 1.9; }
    .signature { margin: 0; font-size: 20px; line-height: 1.8; font-weight: 700; letter-spacing: 0.4px; }
    ${colors(p)}
  `;
  const fontCss = [
    ['Hampe Sans', 'HampeSans-Regular', 400], ['Hampe Sans', 'HampeSans-Bold', 700],
    ['Hampe Mono', 'HampeMono-Regular', 400], ['Hampe Mono', 'HampeMono-Bold', 700],
  ].map(([family, file, weight]) => `@font-face { font-family: '${family}'; font-style: normal; font-weight: ${weight}; font-display: swap; src: url('${new URL(`${file}.woff2`, config.fontBaseUrl)}') format('woff2'); }`).join('\n');
  const mobile = '@media screen and (max-width: 600px) { .email-bg { padding: 12px 0 !important; } .paper { padding: 30px 24px !important; } .title { font-size: 27px !important; } .prose { font-size: 16px !important; } .prose pre { padding: 14px !important; } }';
  const dark = mode === 'auto' ? `@media (prefers-color-scheme: dark) { ${important(colors(palettes.dark))} ${syntaxDarkCss} }` : '';
  return { base, embedded: `${fontCss}\n${mobile}\n${dark}` };
}
