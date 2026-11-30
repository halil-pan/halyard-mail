# Sources and licenses

- **Halyard** template, preview and build code: MIT, copyright 2026 halil-pan. See `LICENSE`.
- **Maizzle** 6.4.1: MIT, https://github.com/maizzle/framework . Installed as a dependency; its compiler and Vue components produce the email layout and inline styles.
- **Hampe Font**: local 0.2.0-preview.1 snapshot copied from Harbor Markdown; this does not imply an upstream published release. The fonts retain their family names and original metadata. See `licenses/fonts/OFL.txt`, `licenses/fonts/UPSTREAM-NOTICES.txt` and `licenses/fonts/upstream/` for Goeist, WenYuan Rounded SC, Maple Mono, Resource Han Rounded and Nerd Fonts notices.
- **Harbor Theme** 0.1.0 palette and TextMate theme snapshots: MIT, copyright 2026 halil-pan; see `licenses/Harbor-MIT.txt`.
- **Hachure** 0.3.0 confirmed base theme roles are reflected in the Harbor palette snapshot. Muted, border and other provisional roles retain Harbor's product values.
- **Halio Badges**: generated with its maintained MIT renderer; `assets/badges/source.json` records the renderer hash and selected static badges. No dynamic build or npm claims are included.
- **markdown-it**, **markdown-it-footnote**, **markdown-it-task-lists**, **Shiki**, **Cheerio**, **Vue** and Maizzle's dependencies are installed by npm. Their licenses remain in `node_modules`; none of their JavaScript is bundled into exported email documents. The preview's `app.js` is original project code.

`assets/sources.json` records source revisions, local-snapshot status and SHA-256 hashes. Builds use these included snapshots and do not modify sibling projects.
