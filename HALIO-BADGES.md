# Halio badges

Paste the following into your README. The images update automatically; the markup stays the same.

<a href="https://github.com/halil-pan/halyard-mail#gh-light-mode-only"><img alt="HL: open source" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/light/signature.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail#gh-dark-mode-only"><img alt="HL: open source" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/dark/signature.svg#gh-dark-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail/actions/workflows/pages.yml?query=branch%3Amain#gh-light-mode-only"><img alt="build status" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/light/build.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail/actions/workflows/pages.yml?query=branch%3Amain#gh-dark-mode-only"><img alt="build status" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/dark/build.svg#gh-dark-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail/blob/main/LICENSE#gh-light-mode-only"><img alt="license: MIT" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/light/license.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan/halyard-mail/blob/main/LICENSE#gh-dark-mode-only"><img alt="license: MIT" src="https://raw.githubusercontent.com/halil-pan/halyard-mail/main/.badges/dark/license.svg#gh-dark-mode-only"></a>

Edit .halio/config.json, then run:

```sh
node .halio/runtime/bin/halio.mjs generate --config .halio/config.json
```

Commit these files to main. Enable GitHub Actions for this repository and run the Halio badges workflow once. Its GITHUB_TOKEN needs contents: write and actions: read, as declared in the workflow.
