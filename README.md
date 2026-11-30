# Halyard

用 Markdown 写个人邮件，保留自己的字体、排版与落款。基于 Maizzle 6，使用 Hampe 字体与 Harbor 配色，提供浅色、深色和自动模式。

**[打开在线邮件编辑器](https://halil-pan.github.io/halyard-mail/)** · [GitHub 仓库](https://github.com/halil-pan/halyard-mail)

<!-- hl-brand:block:halio-badges -->
<a href="https://github.com/halil-pan/halyard-mail#gh-light-mode-only"><img alt="HL: open source" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/light/signature.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail#gh-dark-mode-only"><img alt="HL: open source" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/dark/signature.svg#gh-dark-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail/actions/workflows/pages.yml?query=branch%3Amain#gh-light-mode-only"><img alt="build status" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/light/build.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail/actions/workflows/pages.yml?query=branch%3Amain#gh-dark-mode-only"><img alt="build status" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/dark/build.svg#gh-dark-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail/blob/main/LICENSE#gh-light-mode-only"><img alt="license: MIT" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/light/license.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail/blob/main/LICENSE#gh-dark-mode-only"><img alt="license: MIT" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/dark/license.svg#gh-dark-mode-only"></a>
<!-- /hl-brand:block:halio-badges -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/screenshots/preview-dark.png">
  <img alt="Halyard 邮件编辑与预览" src="./assets/screenshots/preview-light.png">
</picture>

## 在线写信

打开[在线编辑器](https://halil-pan.github.io/halyard-mail/)，修改标题、副标题、署名和 Markdown，预览会自动更新。写好后点击“复制邮件”，粘贴到飞书邮件正文；也可以下载邮件 HTML、纯文本或 Markdown。

解析、高亮和排版都在浏览器内完成，正文不上传到服务器。草稿保存在当前浏览器，刷新后可以继续编辑；它不会自动同步到其他设备，重要内容请下载备份。项目不包含邮件发送功能。

## 本地运行

需要 Node.js 22.12 或更新版本。

```sh
npm ci
npm run dev
```

打开 [http://127.0.0.1:4187](http://127.0.0.1:4187)。修改标题、副标题、署名和 Markdown，预览会自动更新。署名默认 HL，可以编辑或留空隐藏；没有固定的结尾句或额外隐藏摘要。页面使用一份直接可编辑的信笺，支持浅色、深色、跟随系统，以及桌面/手机宽度。

日常使用只需写好正文，点击“复制邮件”，再粘贴到飞书邮箱的正文里。页面只有一份预览；“桌面 / 手机”只改变查看宽度，不会生成两封不同的邮件。“下载”用于把邮件文件、纯文本或 Markdown 保存到电脑。

复制和预览使用相同的邮件片段。邮件随可用宽度收缩，保留代码框与引用框，长代码和链接可以换行；超过三列的 Markdown 表格转为带字段名的逐条内容。它不依赖粘贴后容易被删除的媒体查询，也不设置固定 680px 列宽。下载的 HTML 文件仍保留网络字体与自动暗色规则，适合交给 HTML 邮件发送工具。

浏览器编辑保存在本机 localStorage，不会写回源码。需要长期维护正文时，把内容保存到 `content/`；浏览器草稿请下载备份。项目不包含邮件发送功能。

端口被占用时可运行 `HALYARD_PORT=4190 npm run dev`。

## 生成邮件文件

```sh
npm run build
```

输出到 `dist/letters/`，每封信包含：

- `letter-light.html`：浅色版。
- `letter-dark.html`：深色版。
- `letter-auto.html`：以浅色为基础，保留支持客户端的自动暗黑规则。
- 同名 `.txt`：纯文本版本。便笺同理，前缀为 `note`。

`dist/index.html` 是完整编辑器入口，只需静态服务器即可编辑、预览、复制和下载，不依赖本机 API。请通过 HTTP / HTTPS 打开，不要直接双击 HTML；复制排版需要 HTTPS 或 localhost 的安全上下文。

GitHub Actions 在 `main` 更新后执行构建与检查，再把 `dist/` 部署到 GitHub Pages。仓库 Pages 的发布来源应设为 **GitHub Actions**。本地可以用 `python3 -m http.server 4191 --directory dist` 验证同一份静态产物。

HTML 可交给支持 HTML 的邮件发送工具；发送时建议同时提供 `.txt`，组成 multipart/alternative 邮件。直接粘进 Gmail 编辑框会丢失部分样式，不等同于发送原始 HTML。[Gmail 样式说明](https://developers.google.com/workspace/gmail/design/css)

## 换成自己的内容

- `halyard.config.mjs`：默认署名、字体托管地址、字体回退与信纸宽度。
- `content/index.mjs`：标题和副标题；第一条记录是编辑器默认信笺，其他记录仍参与批量导出。
- `content/*.md`：正文。支持标题、链接、引用、列表、代码、表格、脚注和任务列表。原始 HTML 输入关闭，任务复选框转成静态文字。
- `emails/letter.vue`：Maizzle 邮件外壳，包含标题、副标题、正文与可编辑署名；没有自动附加英文标识、编号、日期、结尾句或推广页脚。
- `lib/styles.mjs`：邮件专用排版，保留 Harbor 的字体角色、色彩和阅读节奏，使用具体颜色与基础选择器。
- `lib/clipboard.mjs`：飞书富文本粘贴片段，独立处理阅读宽度、字号、间距、代码框与原生列表结构。
- `lib/markdown-core.mjs`：本地构建和浏览器共用的 Markdown、安全转义与高亮 HTML 处理。
- `lib/browser-engine.mjs`、`preview/render-worker.js`：在 Web Worker 内生成在线邮件；主题和所需语法随站点打包，不依赖外部 CDN。

批量邮件由 Maizzle 的 Vue SSR、CSS 内联和纯文本管线生成；在线编辑器使用同一套 Markdown 和兼容排版，在浏览器后台线程中解析并高亮。自动深色样式使用普通类名，不依赖 CSS 变量。导出的邮件没有 JavaScript。

## 字体与黑白两版

下载的 HTML 默认引用已托管的 Harbor Markdown 字体地址，可以在配置中替换为自己的公开 HTTPS 地址；邮件不会把整套中文字体嵌为 Base64。飞书粘贴会丢弃字体加载规则，所以页面预览保留字体名称和系统回退，不额外加载收件时无法保证存在的网络字体。

四份中文字体约 24 MiB，是本地构建快照，不代表上游同版本已发布。网络字体体积与客户端能力都会影响加载；对正式投递，可按实际文字和字重另做子集。未能加载字体时保留系统字体回退。

自动暗黑是渐进增强，无法保证每个邮箱都按指定颜色显示。Gmail 会过滤自定义字体与常规暗黑媒体查询，部分客户端会自动改色；固定浅/深版也不等于强制所有邮箱遵守。应通过实际发送方式检查目标邮箱。[兼容依据](https://www.caniemail.com/features/css-at-font-face/)、[Gmail 官方规则](https://developers.google.com/workspace/gmail/design/css)

浏览器预览仅供排版参考，当前客户端实测范围见 [QA.md](./QA.md)。

## 开发与来源

```sh
npm run check
```

正常构建只使用项目内的资源快照，不依赖相邻目录。需要主动更新字体、主题时：

```sh
npm run sync:assets -- /absolute/path/to/harbor-markdown
npm run check
```

来源版本与哈希在 `assets/sources.json`。本项目应用 Hachure 0.3.0 的基础主题色；Hampe 字体与信笺布局是本项目的选择，不改变共享品牌规范中仍待定的字体和布局规则。

README 的署名、CI 和许可徽章由 Halio 生成。配置见 `.halio/config.json`；CI 对应 `pages.yml` 的 **CI and Pages**，由独立工作流自动更新。此项目没有发布 npm 包，所以不显示 npm 版本。

代码采用 [MIT](./LICENSE)；字体保留 OFL 1.1 与上游声明；Harbor 快照沿用 MIT。详见 [来源与许可](./UPSTREAM-NOTICES.md)。
